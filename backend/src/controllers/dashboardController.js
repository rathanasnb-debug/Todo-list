const Task = require('../models/Task');

// @desc    Get dashboard statistics for current student
// @route   GET /api/dashboard/stats
// @access  Private
const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const now = new Date();

    const allTasks = await Task.find({ userId }).sort({ dueDate: 1 });

    const totalTasks = allTasks.length;
    const completedTasks = allTasks.filter((t) => t.status === 'Completed').length;
    const inProgressTasks = allTasks.filter((t) => t.status === 'In Progress').length;
    const pendingTasks = allTasks.filter((t) => t.status !== 'Completed').length;
    const overdueTasks = allTasks.filter(
      (t) => t.status !== 'Completed' && new Date(t.dueDate) < now
    ).length;

    const completionPercentage =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const byCategory = {};
    const byPriority = { Low: 0, Medium: 0, High: 0 };
    const byStatus = { Pending: 0, 'In Progress': 0, Completed: 0 };

    for (const task of allTasks) {
      byCategory[task.category] = (byCategory[task.category] || 0) + 1;
      if (byPriority[task.priority] !== undefined) {
        byPriority[task.priority] += 1;
      }
      if (byStatus[task.status] !== undefined) {
        byStatus[task.status] += 1;
      }
    }

    const recentTasks = [...allTasks]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);

    const upcomingDeadlines = allTasks
      .filter((t) => t.status !== 'Completed')
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 5);

    return res.status(200).json({
      success: true,
      stats: {
        totalTasks,
        completedTasks,
        inProgressTasks,
        pendingTasks,
        overdueTasks,
        completionPercentage,
        byCategory,
        byPriority,
        byStatus,
        recentTasks,
        upcomingDeadlines,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardStats };
