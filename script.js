/*
  Glass To-Do App
  Beginner-friendly JavaScript with comments for clarity.
*/

const STORAGE_KEY = "glassTodoTasks";
const THEME_KEY = "glassTodoTheme";

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const categorySelect = document.getElementById("categorySelect");
const prioritySelect = document.getElementById("prioritySelect");
const dueDateInput = document.getElementById("dueDateInput");

const taskList = document.getElementById("taskList");
const searchInput = document.getElementById("searchInput");
const filterButtons = document.querySelectorAll(".filter-btn");
const clearCompletedBtn = document.getElementById("clearCompletedBtn");
const taskCounter = document.getElementById("taskCounter");
const emptyState = document.getElementById("emptyState");

const progressFill = document.getElementById("progressFill");
const progressText = document.getElementById("progressText");

const themeToggle = document.getElementById("themeToggle");
const liveDate = document.getElementById("liveDate");
const greetingText = document.getElementById("greetingText");
const toast = document.getElementById("toast");
const loadingScreen = document.getElementById("loadingScreen");
const mobileAddBtn = document.getElementById("mobileAddBtn");

const confettiCanvas = document.getElementById("confettiCanvas");
const confettiCtx = confettiCanvas.getContext("2d");

let tasks = [];
let currentFilter = "all";
let searchQuery = "";
let toastTimeoutId = null;
let confettiParticles = [];
let confettiAnimationId = null;

function createId() {
  return Date.now() + Math.floor(Math.random() * 1000);
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadTasks() {
  const savedTasks = localStorage.getItem(STORAGE_KEY);
  if (!savedTasks) return;

  try {
    tasks = JSON.parse(savedTasks);
  } catch (error) {
    tasks = [];
  }
}

function saveTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
}

function loadTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === "dark") {
    document.body.classList.add("dark");
    themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  if (toastTimeoutId) clearTimeout(toastTimeoutId);
  toastTimeoutId = setTimeout(() => {
    toast.classList.remove("show");
  }, 1900);
}

function formatDate(rawDate) {
  if (!rawDate) return "No due date";
  const date = new Date(rawDate + "T00:00:00");
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getGreetingByTime() {
  const currentHour = new Date().getHours();
  if (currentHour < 12) return "Good morning! Let's do great work.";
  if (currentHour < 18) return "Good afternoon! Stay productive.";
  return "Good evening! Finish strong.";
}

function updateLiveDate() {
  liveDate.textContent = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  greetingText.textContent = getGreetingByTime();
}

function getFilteredTasks() {
  return tasks.filter((task) => {
    const matchesSearch = task.title
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (currentFilter === "completed") return task.completed;
    if (currentFilter === "pending") return !task.completed;
    return true;
  });
}

function updateTaskCounter() {
  const pendingCount = tasks.filter((task) => !task.completed).length;
  taskCounter.textContent = `${pendingCount} pending / ${tasks.length} total`;
}

function updateProgress() {
  if (tasks.length === 0) {
    progressFill.style.width = "0%";
    progressText.textContent = "0%";
    return;
  }

  const completedCount = tasks.filter((task) => task.completed).length;
  const percentage = Math.round((completedCount / tasks.length) * 100);
  progressFill.style.width = `${percentage}%`;
  progressText.textContent = `${percentage}%`;

  if (percentage === 100 && tasks.length > 0) runConfetti();
}

function createTaskElement(task) {
  const li = document.createElement("li");
  li.className = `task-item ${task.completed ? "completed" : ""}`;
  li.dataset.id = task.id;
  li.draggable = true;

  const priorityClass = `priority-${task.priority.toLowerCase()}`;

  li.innerHTML = `
    <button class="check-wrap ${task.completed ? "checked" : ""}" aria-label="Toggle complete"></button>
    <div class="task-main">
      <div class="task-topline">
        <p class="task-title">${task.title}</p>
        <span class="pill category-pill">${task.category}</span>
        <span class="pill ${priorityClass}">${task.priority}</span>
      </div>
      <p class="task-meta">
        <i class="fa-regular fa-calendar"></i> ${formatDate(task.dueDate)}
      </p>
    </div>
    <div class="task-actions">
      <button class="action-btn edit" aria-label="Edit task">
        <i class="fa-solid fa-pen"></i>
      </button>
      <button class="action-btn delete" aria-label="Delete task">
        <i class="fa-solid fa-trash"></i>
      </button>
    </div>
  `;

  const checkBtn = li.querySelector(".check-wrap");
  const editBtn = li.querySelector(".edit");
  const deleteBtn = li.querySelector(".delete");

  checkBtn.addEventListener("click", () => toggleTask(task.id));
  editBtn.addEventListener("click", () => editTask(task.id));
  deleteBtn.addEventListener("click", () => deleteTask(task.id));

  // Drag and drop sorting behavior
  li.addEventListener("dragstart", () => {
    li.classList.add("dragging");
  });

  li.addEventListener("dragend", () => {
    li.classList.remove("dragging");
    persistOrderFromDOM();
  });

  return li;
}

function renderTasks() {
  taskList.innerHTML = "";
  const visibleTasks = getFilteredTasks();

  visibleTasks.forEach((task) => {
    taskList.appendChild(createTaskElement(task));
  });

  emptyState.style.display = visibleTasks.length === 0 ? "block" : "none";
  updateTaskCounter();
  updateProgress();
}

function addTask(event) {
  event.preventDefault();

  const title = taskInput.value.trim();
  if (!title) return;

  tasks.unshift({
    id: createId(),
    title,
    category: categorySelect.value,
    priority: prioritySelect.value,
    dueDate: dueDateInput.value,
    completed: false,
  });

  saveTasks();
  renderTasks();
  taskForm.reset();
  prioritySelect.value = "Medium";
  categorySelect.value = "Work";
  showToast("Task added successfully");
}

function deleteTask(taskId) {
  tasks = tasks.filter((task) => task.id !== taskId);
  saveTasks();
  renderTasks();
  showToast("Task deleted");
}

function toggleTask(taskId) {
  tasks = tasks.map((task) =>
    task.id === taskId ? { ...task, completed: !task.completed } : task
  );
  saveTasks();
  renderTasks();
}

function editTask(taskId) {
  const selectedTask = tasks.find((task) => task.id === taskId);
  if (!selectedTask) return;

  const newTitle = prompt("Edit task title:", selectedTask.title);
  if (newTitle === null) return;
  const cleanedTitle = newTitle.trim();
  if (!cleanedTitle) return;

  const newDueDate = prompt(
    "Edit due date (YYYY-MM-DD) or leave empty:",
    selectedTask.dueDate || ""
  );

  tasks = tasks.map((task) => {
    if (task.id !== taskId) return task;
    return {
      ...task,
      title: cleanedTitle,
      dueDate: newDueDate === null ? task.dueDate : newDueDate.trim(),
    };
  });

  saveTasks();
  renderTasks();
  showToast("Task updated");
}

function clearCompletedTasks() {
  const beforeCount = tasks.length;
  tasks = tasks.filter((task) => !task.completed);

  if (tasks.length === beforeCount) {
    showToast("No completed tasks to clear");
    return;
  }

  saveTasks();
  renderTasks();
  showToast("Completed tasks cleared");
}

function setFilter(filterName) {
  currentFilter = filterName;
  filterButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.filter === filterName);
  });
  renderTasks();
}

function setupListDragAndDrop() {
  taskList.addEventListener("dragover", (event) => {
    event.preventDefault();
    const afterElement = getDragAfterElement(taskList, event.clientY);
    const draggable = document.querySelector(".dragging");
    if (!draggable) return;

    if (afterElement == null) {
      taskList.appendChild(draggable);
    } else {
      taskList.insertBefore(draggable, afterElement);
    }
  });
}

function getDragAfterElement(container, y) {
  const draggableElements = [
    ...container.querySelectorAll(".task-item:not(.dragging)"),
  ];

  return draggableElements.reduce(
    (closest, child) => {
      const box = child.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;
      if (offset < 0 && offset > closest.offset) {
        return { offset, element: child };
      }
      return closest;
    },
    { offset: Number.NEGATIVE_INFINITY, element: null }
  ).element;
}

function persistOrderFromDOM() {
  const orderedIds = [
    ...taskList.querySelectorAll(".task-item"),
  ].map((item) => Number(item.dataset.id));

  // If filtered view is active, skip reordering to avoid confusion
  if (currentFilter !== "all" || searchQuery.trim() !== "") return;

  tasks.sort((a, b) => orderedIds.indexOf(a.id) - orderedIds.indexOf(b.id));
  saveTasks();
}

function toggleTheme() {
  const isDark = document.body.classList.toggle("dark");
  saveTheme(isDark ? "dark" : "light");
  themeToggle.innerHTML = isDark
    ? '<i class="fa-solid fa-sun"></i>'
    : '<i class="fa-solid fa-moon"></i>';
}

function setupRevealAnimation() {
  const revealElements = document.querySelectorAll(".reveal");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  revealElements.forEach((element) => observer.observe(element));
}

function resizeConfettiCanvas() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}

function runConfetti() {
  if (confettiAnimationId) return;

  resizeConfettiCanvas();
  confettiParticles = Array.from({ length: 140 }, () => ({
    x: Math.random() * confettiCanvas.width,
    y: -20 - Math.random() * confettiCanvas.height * 0.5,
    size: 4 + Math.random() * 7,
    speedY: 2 + Math.random() * 3,
    speedX: -1 + Math.random() * 2,
    color: ["#6366f1", "#8b5cf6", "#10b981", "#f59e0b", "#ec4899"][
      Math.floor(Math.random() * 5)
    ],
    rotation: Math.random() * Math.PI,
  }));

  let frames = 0;
  const maxFrames = 180;

  function animate() {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    confettiParticles.forEach((particle) => {
      particle.x += particle.speedX;
      particle.y += particle.speedY;
      particle.rotation += 0.07;

      confettiCtx.save();
      confettiCtx.translate(particle.x, particle.y);
      confettiCtx.rotate(particle.rotation);
      confettiCtx.fillStyle = particle.color;
      confettiCtx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * 0.6);
      confettiCtx.restore();
    });

    frames += 1;
    if (frames < maxFrames) {
      confettiAnimationId = requestAnimationFrame(animate);
    } else {
      cancelAnimationFrame(confettiAnimationId);
      confettiAnimationId = null;
      confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  confettiAnimationId = requestAnimationFrame(animate);
}

function hideLoadingScreen() {
  setTimeout(() => {
    loadingScreen.classList.add("hide");
  }, 750);
}

function init() {
  loadTheme();
  loadTasks();
  updateLiveDate();
  renderTasks();
  setupListDragAndDrop();
  setupRevealAnimation();
  hideLoadingScreen();

  taskForm.addEventListener("submit", addTask);
  clearCompletedBtn.addEventListener("click", clearCompletedTasks);
  searchInput.addEventListener("input", (event) => {
    searchQuery = event.target.value;
    renderTasks();
  });
  themeToggle.addEventListener("click", toggleTheme);
  mobileAddBtn.addEventListener("click", () => taskInput.focus());

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => setFilter(button.dataset.filter));
  });

  window.addEventListener("resize", resizeConfettiCanvas);
  setInterval(updateLiveDate, 60000);
}

init();
