/**
 * AetherTodo - Premium Task Management System
 * Core Logic & State Controller
 */

document.addEventListener('DOMContentLoaded', () => {
    // ==========================================================================
    // State Variables
    // ==========================================================================
    let todos = [];
    let currentFilter = 'all';
    let currentSearch = '';

    // ==========================================================================
    // DOM Selectors
    // ==========================================================================
    const todoForm = document.getElementById('todo-form');
    const todoInput = document.getElementById('todo-input');
    const todoList = document.getElementById('todo-list');
    const emptyState = document.getElementById('empty-state');
    const emptyTitle = document.getElementById('empty-title');
    const emptyDesc = document.getElementById('empty-desc');
    const listFooter = document.getElementById('list-footer');
    
    // Stats elements
    const progressCircle = document.getElementById('progress-circle');
    const progressText = document.getElementById('progress-text');
    const countTotal = document.getElementById('count-total');
    const countPending = document.getElementById('count-pending');
    const countCompleted = document.getElementById('count-completed');
    const itemsLeft = document.getElementById('items-left');
    
    // Controls & filters
    const searchInput = document.getElementById('search-input');
    const btnClearSearch = document.getElementById('btn-clear-search');
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabsSlider = document.getElementById('tabs-slider');
    const btnClearCompleted = document.getElementById('btn-clear-completed');

    // ==========================================================================
    // Initializer
    // ==========================================================================
    function init() {
        loadTodos();
        setupEventListeners();
        updateTabsSlider();
        render();
        // Recalculate slider on resize to make sure it matches the new dimensions
        window.addEventListener('resize', updateTabsSlider);
    }

    // ==========================================================================
    // LocalStorage Operations & Hydration
    // ==========================================================================
    function loadTodos() {
        const saved = localStorage.getItem('aether_todos');
        if (saved) {
            try {
                todos = JSON.parse(saved);
            } catch (e) {
                console.error("Could not parse saved tasks, initializing empty array", e);
                todos = [];
            }
        } else {
            // Seed premium onboarding tasks
            todos = [
                {
                    id: 'seed-1',
                    text: 'Welcome to AetherTodo! 🚀',
                    completed: false,
                    priority: 'high',
                    category: 'work',
                    createdAt: new Date().toISOString()
                },
                {
                    id: 'seed-2',
                    text: 'Try adding a new task and configuring its priority below ⚡',
                    completed: false,
                    priority: 'medium',
                    category: 'ideas',
                    createdAt: new Date().toISOString()
                },
                {
                    id: 'seed-3',
                    text: 'Mark this onboarding item as completed to see the progress ring update 🎉',
                    completed: true,
                    priority: 'low',
                    category: 'personal',
                    createdAt: new Date().toISOString()
                }
            ];
            saveTodos();
        }
    }

    function saveTodos() {
        localStorage.setItem('aether_todos', JSON.stringify(todos));
    }

    // ==========================================================================
    // Event Listener Setup
    // ==========================================================================
    function setupEventListeners() {
        // Form submit
        todoForm.addEventListener('submit', (e) => {
            e.preventDefault();
            addTask();
        });

        // Search input
        searchInput.addEventListener('input', (e) => {
            currentSearch = e.target.value;
            if (currentSearch.trim() !== '') {
                btnClearSearch.style.display = 'flex';
            } else {
                btnClearSearch.style.display = 'none';
            }
            render();
        });

        // Clear search button
        btnClearSearch.addEventListener('click', () => {
            searchInput.value = '';
            currentSearch = '';
            btnClearSearch.style.display = 'none';
            render();
            searchInput.focus();
        });

        // Tabs selection
        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                tabButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
                currentFilter = button.getAttribute('data-filter');
                updateTabsSlider();
                render();
            });
        });

        // Clear completed tasks
        btnClearCompleted.addEventListener('click', () => {
            todos = todos.filter(todo => !todo.completed);
            saveTodos();
            render();
        });
    }

    // ==========================================================================
    // UI Helpers (Sliding Tab & Circular Progress Indicator)
    // ==========================================================================
    function updateTabsSlider() {
        const activeBtn = document.querySelector('.tab-btn.active');
        if (activeBtn && tabsSlider) {
            tabsSlider.style.width = `${activeBtn.offsetWidth}px`;
            tabsSlider.style.left = `${activeBtn.offsetLeft}px`;
        }
    }

    function updateDashboard() {
        const total = todos.length;
        const completed = todos.filter(t => t.completed).length;
        const pending = total - completed;
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

        // Update Text values
        countTotal.textContent = total;
        countPending.textContent = pending;
        countCompleted.textContent = completed;
        progressText.textContent = `${percentage}%`;

        // Update items left indicator
        itemsLeft.textContent = `${pending} active task${pending !== 1 ? 's' : ''} left`;

        // Radial progress SVG logic based on responsive sizes
        const isMobile = window.innerWidth <= 600;
        const radius = isMobile ? 25 : 32;
        const circumference = 2 * Math.PI * radius;
        const offset = circumference - (percentage / 100) * circumference;

        progressCircle.style.strokeDasharray = `${circumference}`;
        progressCircle.style.strokeDashoffset = `${offset}`;
    }

    // ==========================================================================
    // Task Operations (Add, Toggle, Delete)
    // ==========================================================================
    function addTask() {
        const text = todoInput.value.trim();
        if (!text) return;

        // Get priority
        const selectedPriority = document.querySelector('input[name="priority"]:checked').value;
        // Get category
        const selectedCategory = document.querySelector('input[name="category"]:checked').value;

        // Create new Todo object
        const newTodo = {
            id: `task-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            text,
            completed: false,
            priority: selectedPriority,
            category: selectedCategory,
            createdAt: new Date().toISOString()
        };

        todos.unshift(newTodo);
        saveTodos();

        // Clear input form state
        todoInput.value = '';
        todoInput.focus();

        // Reset creation parameters to default
        document.getElementById('prio-medium').checked = true;
        document.getElementById('cat-work').checked = true;

        render();
    }

    window.toggleTask = function(id) {
        todos = todos.map(todo => {
            if (todo.id === id) {
                return { ...todo, completed: !todo.completed };
            }
            return todo;
        });
        saveTodos();
        render();
    };

    window.deleteTask = function(id) {
        const itemElement = document.querySelector(`.todo-item[data-id="${id}"]`);
        if (itemElement) {
            itemElement.classList.add('removing');
            
            // Wait for smooth transition slideOut to finish
            itemElement.addEventListener('animationend', () => {
                todos = todos.filter(todo => todo.id !== id);
                saveTodos();
                render();
            }, { once: true });
        } else {
            // Fallback in case element is not found
            todos = todos.filter(todo => todo.id !== id);
            saveTodos();
            render();
        }
    };

    // ==========================================================================
    // Render Pipeline
    // ==========================================================================
    function render() {
        // Filter tasks
        const filteredTodos = todos.filter(todo => {
            const matchesFilter = currentFilter === 'all' || 
                                 (currentFilter === 'active' && !todo.completed) || 
                                 (currentFilter === 'completed' && todo.completed);
            const matchesSearch = todo.text.toLowerCase().includes(currentSearch.trim().toLowerCase());
            return matchesFilter && matchesSearch;
        });

        // Render tasks
        todoList.innerHTML = '';
        
        if (filteredTodos.length === 0) {
            // Adjust messages based on active query/states
            if (currentSearch.trim() !== '') {
                emptyTitle.textContent = "No search results";
                emptyDesc.textContent = "Try typing another search term or clear the filter.";
            } else if (currentFilter === 'completed') {
                emptyTitle.textContent = "No completed tasks";
                emptyDesc.textContent = "Complete a task to check off your progress.";
            } else if (currentFilter === 'active') {
                emptyTitle.textContent = "No active tasks";
                emptyDesc.textContent = "Enjoy your free time or schedule a new task.";
            } else {
                emptyTitle.textContent = "All caught up!";
                emptyDesc.textContent = "Create a new task to organize your day.";
            }
            emptyState.style.display = 'flex';
            todoList.style.display = 'none';
        } else {
            emptyState.style.display = 'none';
            todoList.style.display = 'flex';

            filteredTodos.forEach(todo => {
                const li = document.createElement('li');
                li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
                li.setAttribute('data-id', todo.id);

                li.innerHTML = `
                    <label class="checkbox-container">
                        <input type="checkbox" ${todo.completed ? 'checked' : ''} onclick="toggleTask('${todo.id}')">
                        <span class="checkmark-circle">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                        </span>
                    </label>
                    <div class="task-content">
                        <span class="task-text">${escapeHTML(todo.text)}</span>
                        <div class="task-badges">
                            <span class="badge badge-${todo.priority}">${todo.priority}</span>
                            <span class="badge badge-cat badge-cat-${todo.category}">${todo.category}</span>
                        </div>
                    </div>
                    <button type="button" class="btn-delete" onclick="deleteTask('${todo.id}')" aria-label="Delete task">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                `;
                todoList.appendChild(li);
            });
        }

        updateDashboard();
    }

    // XSS Prevention Utility
    function escapeHTML(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // Initialize application
    init();
});
