// Global variables
let tasks = [];
let taskIdCounter = 1;
let currentEditingTaskId = null;
let currentDeletingTaskId = null;
let currentFilter = 'all';

// Task class
class Task {
    constructor(text) {
        this.id = taskIdCounter++;
        this.text = text.trim();
        this.completed = false;
        this.createdAt = new Date();
        this.completedAt = null;
    }

    complete() {
        this.completed = true;
        this.completedAt = new Date();
    }

    markPending() {
        this.completed = false;
        this.completedAt = null;
    }

    edit(newText) {
        this.text = newText.trim();
    }

    getFormattedDate() {
        return this.createdAt.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    loadTasksFromStorage();
    setupEventListeners();
    updateStats();
    renderTasks();
});

// Setup event listeners
function setupEventListeners() {
    // Add task button
    document.getElementById('addTaskBtn').addEventListener('click', addTask);

    // Enter key in task input
    document.getElementById('taskInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            addTask();
        }
    });

    // Enter key in edit modal
    document.getElementById('editTaskInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            saveEditedTask();
        }
    });

    // Sidebar navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function() {
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            this.classList.add('active');
            currentFilter = this.dataset.filter;
            renderTasks();
        });
    });

    // Close modals on escape
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeEditModal();
            closeDeleteModal();
        }
    });

    // Close modals on overlay click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', function() {
            this.closest('.modal').classList.remove('active');
        });
    });
}

// Add new task
function addTask() {
    const taskInput = document.getElementById('taskInput');
    const taskText = taskInput.value.trim();

    if (taskText === '') {
        showNotification('Please enter a task!', 'error');
        taskInput.focus();
        return;
    }

    if (taskText.length > 200) {
        showNotification('Task is too long! Maximum 200 characters.', 'error');
        return;
    }

    const newTask = new Task(taskText);
    tasks.push(newTask);

    taskInput.value = '';
    taskInput.focus();

    saveTasksToStorage();
    updateStats();
    renderTasks();
    showNotification('Task added successfully!', 'success');
}

// Toggle task completion
function toggleTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        if (task.completed) {
            task.markPending();
            showNotification('Task marked as pending', 'info');
        } else {
            task.complete();
            showNotification('Great! Task completed!', 'success');
        }

        saveTasksToStorage();
        updateStats();
        renderTasks();
    }
}

// Edit task
function editTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        currentEditingTaskId = taskId;
        document.getElementById('editTaskInput').value = task.text;
        document.getElementById('editModal').classList.add('active');
        document.getElementById('editTaskInput').focus();
        document.getElementById('editTaskInput').select();
    }
}

// Save edited task
function saveEditedTask() {
    const newText = document.getElementById('editTaskInput').value.trim();

    if (newText === '') {
        showNotification('Task cannot be empty!', 'error');
        return;
    }

    if (newText.length > 200) {
        showNotification('Task is too long! Maximum 200 characters.', 'error');
        return;
    }

    const task = tasks.find(t => t.id === currentEditingTaskId);
    if (task) {
        task.edit(newText);
        saveTasksToStorage();
        renderTasks();
        closeEditModal();
        showNotification('Task updated successfully!', 'success');
    }
}

// Close edit modal
function closeEditModal() {
    document.getElementById('editModal').classList.remove('active');
    currentEditingTaskId = null;
}

// Delete task
function deleteTask(taskId) {
    currentDeletingTaskId = taskId;
    document.getElementById('deleteModal').classList.add('active');
}

// Confirm delete
function confirmDelete() {
    if (currentDeletingTaskId) {
        tasks = tasks.filter(t => t.id !== currentDeletingTaskId);
        saveTasksToStorage();
        updateStats();
        renderTasks();
        closeDeleteModal();
        showNotification('Task deleted successfully!', 'success');
    }
}

// Close delete modal
function closeDeleteModal() {
    document.getElementById('deleteModal').classList.remove('active');
    currentDeletingTaskId = null;
}

// Render tasks
function renderTasks() {
    const pendingTasksList = document.getElementById('pendingTasksList');
    const completedTasksList = document.getElementById('completedTasksList');

    const pendingTasks = tasks.filter(task => !task.completed);
    const completedTasks = tasks.filter(task => task.completed);

    // Update counts
    document.getElementById('pendingTaskCount').textContent = pendingTasks.length;
    document.getElementById('completedTaskCount').textContent = completedTasks.length;

    // Render pending tasks
    if (pendingTasks.length === 0) {
        pendingTasksList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <p>No pending tasks</p>
                <small>Add a task to get started</small>
            </div>
        `;
    } else {
        pendingTasksList.innerHTML = pendingTasks.map(task => createTaskHTML(task)).join('');
    }

    // Render completed tasks
    if (completedTasks.length === 0) {
        completedTasksList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-trophy"></i>
                <p>No completed tasks yet</p>
                <small>Complete a task to see it here</small>
            </div>
        `;
    } else {
        completedTasksList.innerHTML = completedTasks.map(task => createTaskHTML(task)).join('');
    }
}

// Create task HTML
function createTaskHTML(task) {
    const completedClass = task.completed ? 'completed' : '';
    const checkedAttr = task.completed ? 'checked' : '';

    return `
        <div class="task-item ${completedClass}">
            <input 
                type="checkbox" 
                class="task-checkbox" 
                ${checkedAttr}
                onchange="toggleTask(${task.id})"
            >
            <div class="task-content">
                <div class="task-text">${escapeHtml(task.text)}</div>
                <div class="task-meta">
                    <span><i class="fas fa-calendar"></i> ${task.getFormattedDate()}</span>
                </div>
            </div>
            <div class="task-actions">
                <button class="task-btn task-btn-edit" onclick="editTask(${task.id})" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="task-btn task-btn-delete" onclick="deleteTask(${task.id})" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;
}

// Update statistics
function updateStats() {
    const totalTasks = tasks.length;
    const pendingTasks = tasks.filter(task => !task.completed).length;
    const completedTasks = tasks.filter(task => task.completed).length;

    document.getElementById('totalCount').textContent = totalTasks;
    document.getElementById('pendingCount').textContent = pendingTasks;
    document.getElementById('completedCount').textContent = completedTasks;
}

// Save tasks to localStorage
function saveTasksToStorage() {
    try {
        localStorage.setItem('todoTasks', JSON.stringify(tasks));
        localStorage.setItem('taskIdCounter', taskIdCounter.toString());
    } catch (error) {
        console.error('Error saving tasks:', error);
        showNotification('Error saving tasks', 'error');
    }
}

// Load tasks from localStorage
function loadTasksFromStorage() {
    try {
        const savedTasks = localStorage.getItem('todoTasks');
        const savedCounter = localStorage.getItem('taskIdCounter');

        if (savedTasks) {
            const parsedTasks = JSON.parse(savedTasks);
            tasks = parsedTasks.map(taskData => {
                const task = new Task(taskData.text);
                task.id = taskData.id;
                task.completed = taskData.completed;
                task.createdAt = new Date(taskData.createdAt);
                task.completedAt = taskData.completedAt ? new Date(taskData.completedAt) : null;
                return task;
            });
        }

        if (savedCounter) {
            taskIdCounter = parseInt(savedCounter);
        }

        // Ensure taskIdCounter is always higher than existing task IDs
        if (tasks.length > 0) {
            const maxId = Math.max(...tasks.map(task => task.id));
            taskIdCounter = Math.max(taskIdCounter, maxId + 1);
        }
    } catch (error) {
        console.error('Error loading tasks:', error);
        tasks = [];
        taskIdCounter = 1;
    }
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification show ${type}`;

    // Add icon
    const icon = document.createElement('i');
    if (type === 'success') {
        icon.className = 'fas fa-check-circle';
    } else if (type === 'error') {
        icon.className = 'fas fa-exclamation-circle';
    } else {
        icon.className = 'fas fa-info-circle';
    }

    notification.innerHTML = '';
    notification.appendChild(icon);
    notification.appendChild(document.createTextNode(message));

    // Auto remove after 3 seconds
    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}
