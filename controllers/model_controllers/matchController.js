const Match = require('../../models/matchModel');
const Team = require('../../models/teamModel');
const Sport = require('../../models/sportModel');
const DBConnection = require('../../config/databaseConnection');

async function resolveUserTeamIds(userId) {
  if (!userId) return [];
  const teams = await Team.find({ 'members.user': userId }).select('_id');
  return teams.map((team) => team._id);
}

// Create Match
exports.createMatch = async (req, res) => {
  const conn = await DBConnection();
  try {
    const { sport, team1, team2, matchDate, venue, status, requestedByRole } = req.body;

    if (requestedByRole !== 'admin') {
      return res.status(403).json({
        status: 'fail',
        message: 'Only admin can schedule matches',
      });
    }

    const sportExists = await Sport.findById(sport);
    if (!sportExists) {
      return res.status(404).json({
        status: 'fail',
        message: 'Sport not found'
      });
    }

    const team1Exists = await Team.findById(team1);
    const team2Exists = await Team.findById(team2);

    if (!team1Exists || !team2Exists) {
      return res.status(404).json({
        status: 'fail',
        message: 'One or both teams not found'
      });
    }

    if (team1 === team2) {
      return res.status(400).json({
        status: 'fail',
        message: 'A team cannot play against itself'
      });
    }

    const match = new Match({ sport, team1, team2, matchDate, venue, status });
    await match.save();

    res.status(201).json({
      status: 'success',
      message: 'Match created successfully',
      data: match
    });

  } catch (error) {
    console.error("❌ createMatch error:", error);
    res.status(500).json({
      status: 'fail',
      message: error.message
    });
  }
};

// Get Scheduled Matches
exports.getScheduledMatches = async (req, res) => {
  const conn = await DBConnection();
  try {
    const { userId, role } = req.query;
    let filter = { status: 'scheduled' };

    if (role !== 'admin' && userId) {
      const userTeamIds = await resolveUserTeamIds(userId);
      filter = {
        ...filter,
        $or: [{ team1: { $in: userTeamIds } }, { team2: { $in: userTeamIds } }],
      };
    }

    const matches = await Match.find(filter)
      .populate('sport')
      .populate('team1')
      .populate('team2')
      .sort({ matchDate: 1 });

    res.status(200).json({
      status: 'success',
      count: matches.length,
      data: matches,
    });

  } catch (error) {
    res.status(500).json({
      status: 'fail',
      message: error.message,
    });
  }
};

// Get All Matches
exports.getAllMatches = async (req, res) => {
  const conn = await DBConnection();
  try {
    const matches = await Match.find()
      .populate('sport')
      .populate('team1')
      .populate('team2');

    res.status(200).json({
      status: 'success',
      count: matches.length,
      data: matches
    });

  } catch (error) {
    res.status(500).json({
      status: 'fail',
      message: error.message
    });
  }
};

// Get Single Match
exports.getSingleMatch = async (req, res) => {
  const conn = await DBConnection();
  try {
    const match = await Match.findById(req.params.id)
      .populate('sport')
      .populate('team1')
      .populate('team2');

    if (!match) {
      return res.status(404).json({
        status: 'fail',
        message: 'Match not found'
      });
    }

    res.status(200).json({
      status: 'success',
      data: match
    });

  } catch (error) {
    res.status(500).json({
      status: 'fail',
      message: error.message
    });
  }
};

// Update Match
exports.updateMatch = async (req, res) => {
  const conn = await DBConnection();
  try {
    const { team1, team2, status } = req.body;

    // Future match complete nahi ho sakta
    if (status === 'completed') {
      const match = await Match.findById(req.params.id);
      if (match && new Date(match.matchDate) > new Date()) {
        return res.status(400).json({
          status: 'fail',
          message: 'Future match cannot be marked as completed'
        });
      }
    }

    if (team1 && team2 && team1 === team2) {
      return res.status(400).json({
        status: 'fail',
        message: 'A team cannot play against itself'
      });
    }

    const updatedMatch = await Match.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedMatch) {
      return res.status(404).json({
        status: 'fail',
        message: 'Match not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Match updated successfully',
      data: updatedMatch
    });

  } catch (error) {
    res.status(500).json({
      status: 'fail',
      message: error.message
    });
  }
};

// Delete Match
exports.deleteMatch = async (req, res) => {
  const conn = await DBConnection();
  try {
    const match = await Match.findById(req.params.id);

    if (!match) {
      return res.status(404).json({
        status: 'fail',
        message: 'Match not found'
      });
    }

    await match.deleteOne();

    res.status(200).json({
      status: 'success',
      message: 'Match deleted successfully'
    });

  } catch (error) {
    res.status(500).json({
      status: 'fail',
      message: error.message
    });
  }
};

// Get Completed (Past) Matches
exports.getCompletedMatches = async (req, res) => {
  const conn = await DBConnection();
  try {
    const { userId, role } = req.query;
    const now = new Date();
    let filter = {
      status: 'completed',
      matchDate: { $lte: now },
    };

    if (role !== 'admin' && userId) {
      const userTeamIds = await resolveUserTeamIds(userId);
      filter = {
        ...filter,
        $or: [{ team1: { $in: userTeamIds } }, { team2: { $in: userTeamIds } }],
      };
    }

    const matches = await Match.find(filter)
      .populate('sport')
      .populate('team1')
      .populate('team2')
      .sort({ matchDate: -1 });

    res.status(200).json({
      status: 'success',
      count: matches.length,
      data: matches
    });

  } catch (error) {
    res.status(500).json({
      status: 'fail',
      message: error.message
    });
  }
};

// Get Ongoing Matches (time-based)
exports.getOngoingMatches = async (req, res) => {
  const conn = await DBConnection();
  try {
    const { userId, role } = req.query;
    const now = new Date();
    const twoHoursAgo = new Date(now - 2 * 60 * 60 * 1000);

    let filter = {
      status: 'scheduled',
      matchDate: { $gte: twoHoursAgo, $lte: now },
    };

    if (role !== 'admin' && userId) {
      const userTeamIds = await resolveUserTeamIds(userId);
      filter = {
        ...filter,
        $or: [{ team1: { $in: userTeamIds } }, { team2: { $in: userTeamIds } }],
      };
    }

    const matches = await Match.find(filter)
      .populate('sport')
      .populate('team1')
      .populate('team2')
      .sort({ matchDate: 1 });

    res.status(200).json({
      status: 'success',
      count: matches.length,
      data: matches
    });

  } catch (error) {
    res.status(500).json({
      status: 'fail',
      message: error.message
    });
  }
};