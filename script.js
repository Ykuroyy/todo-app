// 40代女性向けTODOアプリのJavaScript機能

class TodoApp {
    constructor() {
        this.todos = [];
        this.currentFilter = 'all';
        this.currentCategoryFilter = 'all';
        this.init();
    }

    init() {
        this.loadTodos();
        this.bindEvents();
        this.updateCurrentDate();
        this.render();
        this.checkNotifications();
        
        setInterval(() => {
            this.checkNotifications();
        }, 60000);
    }

    bindEvents() {
        const form = document.getElementById('todoForm');
        const filterBtns = document.querySelectorAll('.filter-btn');
        const categoryFilter = document.getElementById('categoryFilter');

        form.addEventListener('submit', (e) => this.handleAddTodo(e));
        
        filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.handleFilter(e));
        });

        categoryFilter.addEventListener('change', (e) => this.handleCategoryFilter(e));
    }

    handleAddTodo(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const todo = {
            id: Date.now(),
            title: formData.get('title').trim(),
            description: formData.get('description').trim(),
            category: formData.get('category'),
            dueDate: formData.get('dueDate') || null,
            priority: formData.get('priority'),
            completed: false,
            createdAt: new Date().toISOString(),
            completedAt: null
        };

        if (!todo.title) {
            this.showNotification('タスク名を入力してください', 'warning');
            return;
        }

        this.todos.push(todo);
        this.saveTodos();
        this.render();
        e.target.reset();
        
        this.showNotification('タスクを追加しました', 'success');
    }

    handleFilter(e) {
        document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
        e.target.classList.add('active');
        this.currentFilter = e.target.dataset.filter;
        this.render();
    }

    handleCategoryFilter(e) {
        this.currentCategoryFilter = e.target.value;
        this.render();
    }

    toggleTodo(id) {
        const todo = this.todos.find(t => t.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            todo.completedAt = todo.completed ? new Date().toISOString() : null;
            this.saveTodos();
            this.render();
            
            const message = todo.completed ? 'タスクを完了しました！' : 'タスクを未完了に戻しました';
            this.showNotification(message, 'success');
        }
    }

    deleteTodo(id) {
        if (confirm('このタスクを削除しますか？')) {
            this.todos = this.todos.filter(t => t.id !== id);
            this.saveTodos();
            this.render();
            this.showNotification('タスクを削除しました', 'success');
        }
    }

    editTodo(id) {
        const todo = this.todos.find(t => t.id === id);
        if (!todo) return;

        const newTitle = prompt('タスク名を編集:', todo.title);
        if (newTitle && newTitle.trim() !== '') {
            todo.title = newTitle.trim();
            
            const newDescription = prompt('詳細を編集:', todo.description || '');
            todo.description = newDescription ? newDescription.trim() : '';
            
            this.saveTodos();
            this.render();
            this.showNotification('タスクを更新しました', 'success');
        }
    }

    getFilteredTodos() {
        let filtered = [...this.todos];

        // カテゴリフィルター
        if (this.currentCategoryFilter !== 'all') {
            filtered = filtered.filter(todo => todo.category === this.currentCategoryFilter);
        }

        // ステータスフィルター
        const now = new Date();
        switch (this.currentFilter) {
            case 'pending':
                filtered = filtered.filter(todo => !todo.completed);
                break;
            case 'completed':
                filtered = filtered.filter(todo => todo.completed);
                break;
            case 'overdue':
                filtered = filtered.filter(todo => {
                    if (!todo.dueDate || todo.completed) return false;
                    return new Date(todo.dueDate) < now;
                });
                break;
        }

        return filtered.sort((a, b) => {
            if (a.completed !== b.completed) {
                return a.completed - b.completed;
            }
            
            const priorityOrder = { high: 3, medium: 2, low: 1 };
            if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
                return priorityOrder[b.priority] - priorityOrder[a.priority];
            }
            
            if (a.dueDate && b.dueDate) {
                return new Date(a.dueDate) - new Date(b.dueDate);
            }
            if (a.dueDate && !b.dueDate) return -1;
            if (!a.dueDate && b.dueDate) return 1;
            
            return new Date(b.createdAt) - new Date(a.createdAt);
        });
    }

    formatDate(dateString) {
        if (!dateString) return '';
        
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = date - now;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        const options = { month: 'short', day: 'numeric' };
        const formatted = date.toLocaleDateString('ja-JP', options);
        
        if (diffDays < 0) {
            return `${formatted} (${Math.abs(diffDays)}日過ぎ)`;
        } else if (diffDays === 0) {
            return `${formatted} (今日)`;
        } else if (diffDays === 1) {
            return `${formatted} (明日)`;
        } else if (diffDays <= 7) {
            return `${formatted} (${diffDays}日後)`;
        }
        
        return formatted;
    }

    getDueDateClass(dueDate, completed) {
        if (!dueDate || completed) return '';
        
        const now = new Date();
        const due = new Date(dueDate);
        const diffTime = due - now;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays < 0) return 'overdue';
        if (diffDays <= 1) return 'due-soon';
        return '';
    }

    getCategoryName(category) {
        const categories = {
            work: '仕事',
            shopping: '買い物',
            personal: '個人',
            health: '健康',
            family: '家族',
            other: 'その他'
        };
        return categories[category] || category;
    }

    getPriorityName(priority) {
        const priorities = {
            high: '高',
            medium: '普通',
            low: '低'
        };
        return priorities[priority] || priority;
    }

    render() {
        const todoList = document.getElementById('todoList');
        const emptyState = document.getElementById('emptyState');
        const filteredTodos = this.getFilteredTodos();

        if (filteredTodos.length === 0) {
            todoList.innerHTML = '';
            emptyState.style.display = 'block';
        } else {
            emptyState.style.display = 'none';
            todoList.innerHTML = filteredTodos.map(todo => this.createTodoHTML(todo)).join('');
        }

        this.updateStats();
    }

    createTodoHTML(todo) {
        const dueDateClass = this.getDueDateClass(todo.dueDate, todo.completed);
        const itemClasses = [
            'todo-item',
            todo.completed ? 'completed' : '',
            dueDateClass,
            `${todo.priority}-priority`
        ].filter(Boolean).join(' ');

        return `
            <div class="${itemClasses}">
                <div class="todo-header">
                    <input type="checkbox" 
                           class="todo-checkbox" 
                           ${todo.completed ? 'checked' : ''} 
                           onchange="todoApp.toggleTodo(${todo.id})">
                    <div class="todo-content">
                        <div class="todo-title ${todo.completed ? 'completed' : ''}">${this.escapeHtml(todo.title)}</div>
                        ${todo.description ? `<div class="todo-description">${this.escapeHtml(todo.description)}</div>` : ''}
                        <div class="todo-meta">
                            <span class="todo-category category-${todo.category}">${this.getCategoryName(todo.category)}</span>
                            ${todo.dueDate ? `<span class="todo-due-date ${dueDateClass}">📅 ${this.formatDate(todo.dueDate)}</span>` : ''}
                            <span class="todo-priority priority-${todo.priority}">優先度: ${this.getPriorityName(todo.priority)}</span>
                        </div>
                        <div class="todo-actions">
                            <button class="action-btn edit-btn" onclick="todoApp.editTodo(${todo.id})">編集</button>
                            <button class="action-btn delete-btn" onclick="todoApp.deleteTodo(${todo.id})">削除</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    updateStats() {
        const totalCount = this.todos.length;
        const pendingCount = this.todos.filter(t => !t.completed).length;
        const completedCount = this.todos.filter(t => t.completed).length;

        document.getElementById('totalCount').textContent = totalCount;
        document.getElementById('pendingCount').textContent = pendingCount;
        document.getElementById('completedCount').textContent = completedCount;
    }

    updateCurrentDate() {
        const now = new Date();
        const options = { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric', 
            weekday: 'long' 
        };
        document.getElementById('currentDate').textContent = now.toLocaleDateString('ja-JP', options);
    }

    checkNotifications() {
        const now = new Date();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        this.todos.forEach(todo => {
            if (todo.completed || !todo.dueDate) return;
            
            const dueDate = new Date(todo.dueDate);
            const timeDiff = dueDate - now;
            const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
            
            const notificationKey = `notification_${todo.id}_${todo.dueDate}`;
            const hasNotified = localStorage.getItem(notificationKey);
            
            if (daysDiff <= 0 && !hasNotified) {
                this.showNotification(
                    `⚠️ 期限切れ: ${todo.title}`,
                    'warning'
                );
                localStorage.setItem(notificationKey, 'true');
            } else if (daysDiff === 1 && !hasNotified) {
                this.showNotification(
                    `⏰ 明日期限: ${todo.title}`,
                    'warning'
                );
                localStorage.setItem(notificationKey, 'true');
            }
        });
    }

    showNotification(message, type = 'info') {
        const container = document.getElementById('notificationContainer');
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        container.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 5000);
        
        if (type === 'warning' || type === 'error') {
            if ('Notification' in window && Notification.permission === 'granted') {
                new Notification('TODOリスト通知', {
                    body: message,
                    icon: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEyIDJMMTMuMDkgOC4yNkwyMCA5TDEzLjA5IDE1Ljc0TDEyIDIyTDEwLjkxIDE1Ljc0TDQgOUwxMC45MSA4LjI2TDEyIDJaIiBmaWxsPSIjNkI3M0ZGIi8+Cjwvc3ZnPgo='
                });
            }
        }
    }

    requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    this.showNotification('通知が有効になりました', 'success');
                }
            });
        }
    }

    saveTodos() {
        localStorage.setItem('todoApp_todos', JSON.stringify(this.todos));
    }

    loadTodos() {
        const saved = localStorage.getItem('todoApp_todos');
        if (saved) {
            this.todos = JSON.parse(saved);
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    exportTodos() {
        const dataStr = JSON.stringify(this.todos, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `todos_${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        
        URL.revokeObjectURL(url);
        this.showNotification('TODOリストをエクスポートしました', 'success');
    }

    importTodos(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedTodos = JSON.parse(e.target.result);
                if (Array.isArray(importedTodos)) {
                    if (confirm('現在のTODOリストに追加しますか？（キャンセルすると置き換わります）')) {
                        this.todos = [...this.todos, ...importedTodos];
                    } else {
                        this.todos = importedTodos;
                    }
                    this.saveTodos();
                    this.render();
                    this.showNotification('TODOリストをインポートしました', 'success');
                }
            } catch (error) {
                this.showNotification('ファイルの読み込みに失敗しました', 'error');
            }
        };
        reader.readAsText(file);
    }
}

// アプリケーションの初期化
let todoApp;

document.addEventListener('DOMContentLoaded', () => {
    todoApp = new TodoApp();
    
    setTimeout(() => {
        todoApp.requestNotificationPermission();
    }, 2000);
});

// キーボードショートカット
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
            case 'n':
                e.preventDefault();
                document.getElementById('todoTitle').focus();
                break;
            case 'e':
                e.preventDefault();
                if (todoApp) {
                    todoApp.exportTodos();
                }
                break;
        }
    }
});