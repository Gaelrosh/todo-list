/*
  To-Do List application logic.

  Features implemented:
  - Add new task
  - Edit existing task
  - Delete task
  - Toggle completed/pending status
  - Priority levels: high, medium, low
  - Simple localStorage persistence so tasks remain after refresh

  Data shape:
  {
    id: number,
    title: string,
    description: string,
    priority: "high" | "medium" | "low",
    completed: boolean
  }
*/

const todoForm = document.getElementById("todo-form");
const titleInput = document.getElementById("title");
const descriptionInput = document.getElementById("description");
const priorityInput = document.getElementById("priority");
const taskList = document.getElementById("task-list");
const emptyState = document.getElementById("empty-state");
const taskCount = document.getElementById("task-count");

const STORAGE_KEY = "todo-list-tasks";

/*
  Tracks whether the form is creating a new task or editing an existing one.
  If null, we are adding.
  If it contains an id, we are editing that task.
*/
let editingTaskId = null;

/*
  Load saved tasks from localStorage if available.
*/
let tasks = loadTasks();

/*
  Initial UI render when the page loads.
*/
renderTasks();

/*
  Handle form submission for both add and edit flows.
*/
todoForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  const priority = priorityInput.value;

  if (!title || !description || !priority) {
    alert("Please fill in the title, description, and priority.");
    return;
  }

  if (editingTaskId === null) {
    addTask(title, description, priority);
  } else {
    updateTask(editingTaskId, title, description, priority);
  }

  resetForm();
  renderTasks();
});

/*
  Event delegation for task actions.
  This keeps the code simpler because task cards are rendered dynamically.
*/
taskList.addEventListener("click", function (event) {
  const button = event.target.closest("button");

  if (!button) {
    return;
  }

  const action = button.dataset.action;
  const taskId = Number(button.dataset.id);

  if (action === "toggle") {
    toggleTaskStatus(taskId);
    renderTasks();
  }

  if (action === "edit") {
    startEditTask(taskId);
  }

  if (action === "delete") {
    deleteTask(taskId);
    renderTasks();
  }
});

/*
  Create and store a new task.
*/
function addTask(title, description, priority) {
  const task = {
    id: Date.now(),
    title,
    description,
    priority,
    completed: false,
  };

  /*
    Add new tasks to the top of the list so the newest item is easy to see.
  */
  tasks.unshift(task);
  saveTasks();
}

/*
  Update an existing task after editing.
*/
function updateTask(taskId, title, description, priority) {
  tasks = tasks.map((task) => {
    if (task.id === taskId) {
      return {
        ...task,
        title,
        description,
        priority,
      };
    }

    return task;
  });

  editingTaskId = null;
  saveTasks();
}

/*
  Fill the form with the selected task's values.
  The submit button text changes to make the edit mode clear to the user.
*/
function startEditTask(taskId) {
  const task = tasks.find((item) => item.id === taskId);

  if (!task) {
    return;
  }

  titleInput.value = task.title;
  descriptionInput.value = task.description;
  priorityInput.value = task.priority;
  editingTaskId = taskId;

  const submitButton = todoForm.querySelector('button[type="submit"]');
  submitButton.textContent = "Update Task";

  titleInput.focus();
}

/*
  Toggle a task between completed and pending states.
*/
function toggleTaskStatus(taskId) {
  tasks = tasks.map((task) => {
    if (task.id === taskId) {
      return {
        ...task,
        completed: !task.completed,
      };
    }

    return task;
  });

  saveTasks();
}

/*
  Remove a task after confirming with the user.
*/
function deleteTask(taskId) {
  const taskToDelete = tasks.find((task) => task.id === taskId);

  if (!taskToDelete) {
    return;
  }

  const confirmed = window.confirm(
    `Delete "${taskToDelete.title}" from your todo list?`
  );

  if (!confirmed) {
    return;
  }

  tasks = tasks.filter((task) => task.id !== taskId);

  /*
    If the task being deleted is currently being edited,
    reset the form to avoid leaving the UI in an inconsistent state.
  */
  if (editingTaskId === taskId) {
    resetForm();
  }

  saveTasks();
}

/*
  Reset the form back to add mode.
*/
function resetForm() {
  todoForm.reset();
  editingTaskId = null;

  const submitButton = todoForm.querySelector('button[type="submit"]');
  submitButton.textContent = "Add Task";
}

/*
  Render all tasks to the page.
*/
function renderTasks() {
  taskList.innerHTML = "";

  if (tasks.length === 0) {
    emptyState.style.display = "block";
  } else {
    emptyState.style.display = "none";
  }

  tasks.forEach((task) => {
    const taskCard = document.createElement("article");
    taskCard.className = `task-card ${task.completed ? "completed" : "pending"}`;

    taskCard.innerHTML = `
      <div class="task-card-header">
        <div class="task-card-header-left">
          <h3 class="task-title">${escapeHtml(task.title)}</h3>
          <div class="badge-row">
            <span class="priority-badge ${task.priority}">
              ${capitalize(task.priority)} Priority
            </span>
            <span class="status-badge ${task.completed ? "completed" : "pending"}">
              ${task.completed ? "Completed" : "Pending"}
            </span>
          </div>
        </div>
      </div>

      <p class="task-description">${escapeHtml(task.description)}</p>

      <div class="task-actions">
        <button
          type="button"
          class="btn ${task.completed ? "" : "btn-success"}"
          data-action="toggle"
          data-id="${task.id}"
        >
          ${task.completed ? "Mark as Pending" : "Mark as Complete"}
        </button>

        <button
          type="button"
          class="btn"
          data-action="edit"
          data-id="${task.id}"
        >
          Edit
        </button>

        <button
          type="button"
          class="btn btn-danger"
          data-action="delete"
          data-id="${task.id}"
        >
          Delete
        </button>
      </div>
    `;

    taskList.appendChild(taskCard);
  });

  updateTaskCount();
}

/*
  Update the task counter text.
*/
function updateTaskCount() {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const pending = total - completed;

  taskCount.textContent = `${total} task${total === 1 ? "" : "s"} • ${pending} pending • ${completed} completed`;
}

/*
  Save tasks to localStorage.
*/
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

/*
  Load tasks from localStorage safely.
*/
function loadTasks() {
  const storedTasks = localStorage.getItem(STORAGE_KEY);

  if (!storedTasks) {
    return [];
  }

  try {
    const parsedTasks = JSON.parse(storedTasks);

    /*
      Ensure we always return an array even if storage content gets corrupted.
    */
    return Array.isArray(parsedTasks) ? parsedTasks : [];
  } catch (error) {
    console.error("Failed to load tasks from localStorage:", error);
    return [];
  }
}

/*
  Utility: capitalize first letter for display text.
*/
function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/*
  Utility: escape user input before placing it into innerHTML.
  This prevents user-entered HTML from being interpreted by the browser.
*/
function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}