const Task = require('../models/Task');

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res, next) => {
  try {
    const { title, description, subject, category, priority, dueDate, status } = req.body;

    if (!title || !subject || !dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Title, subject, and due date are required',
      });
    }

    const parsedDate = new Date(dueDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid due date',
      });
    }

    const task = await Task.create({
      userId: req.user._id,
      title: title.trim(),
      description: description ? description.trim() : '',
      subject: subject.trim(),
      category: category || 'Homework',
      priority: priority || 'Medium',
      dueDate: parsedDate,
      status: status || 'Pending',
    });

    return res.status(201).json({
      success: true,
      message: 'Task created successfully',
      task,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all tasks for authenticated user with search, filters, and sort
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res, next) => {
  try {
    const { search, subject, category, priority, status, sort = 'dueDate_asc' } = req.query;

    const query = { userId: req.user._id };

    if (search && search.trim()) {
      query.title = { $regex: search.trim(), $options: 'i' };
    }

    if (subject && subject !== 'All') {
      query.subject = { $regex: `^${subject.trim()}$`, $options: 'i' };
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    if (priority && priority !== 'All') {
      query.priority = priority;
    }

    if (status && status !== 'All') {
      query.status = status;
    }

    let sortOption = { dueDate: 1, createdAt: -1 };
    if (sort === 'dueDate_desc') {
      sortOption = { dueDate: -1, createdAt: -1 };
    } else if (sort === 'createdAt_desc') {
      sortOption = { createdAt: -1 };
    } else if (sort === 'priority_desc') {
      sortOption = { priority: 1, dueDate: 1 };
    }

    const tasks = await Task.find(query).sort(sortOption);

    return res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single task by ID (owned by user)
// @route   GET /api/tasks/:id
// @access  Private
const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    return res.status(200).json({
      success: true,
      task,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an existing task (owned by user)
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    const allowedFields = ['title', 'description', 'subject', 'category', 'priority', 'dueDate', 'status'];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (field === 'dueDate') {
          const parsed = new Date(req.body[field]);
          if (Number.isNaN(parsed.getTime())) {
            return res.status(400).json({ success: false, message: 'Invalid due date' });
          }
          task.dueDate = parsed;
        } else if (typeof req.body[field] === 'string') {
          task[field] = req.body[field].trim();
        } else {
          task[field] = req.body[field];
        }
      }
    }

    const updated = await task.save();
    return res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      task: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update task status only
// @route   PATCH /api/tasks/:id/status
// @access  Private
const updateTaskStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Pending', 'In Progress', 'Completed'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be one of: Pending, In Progress, Completed',
      });
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { status },
      { new: true, runValidators: true }
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: `Task marked as ${status}`,
      task,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a task (owned by user)
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Task deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
};
