import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

type Status = 'Backlog' | 'In Progress' | 'Review' | 'Done';
type Priority = 'Low' | 'Medium' | 'High';
interface Task { id: number; title: string; project: string; assignee: string; status: Status; priority: Priority; }

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  readonly columns: Status[] = ['Backlog', 'In Progress', 'Review', 'Done'];
  readonly tasks = signal<Task[]>([
    { id: 1, title: 'Create onboarding analytics', project: 'Growth OS', assignee: 'AM', status: 'Backlog', priority: 'High' },
    { id: 2, title: 'Polish empty states', project: 'FlowBoard', assignee: 'SK', status: 'Backlog', priority: 'Medium' },
    { id: 3, title: 'Build activity timeline', project: 'FlowBoard', assignee: 'TB', status: 'In Progress', priority: 'High' },
    { id: 4, title: 'Improve keyboard navigation', project: 'Design System', assignee: 'AM', status: 'In Progress', priority: 'Medium' },
    { id: 5, title: 'Review billing workflow', project: 'Growth OS', assignee: 'SK', status: 'Review', priority: 'High' },
    { id: 6, title: 'Launch responsive dashboard', project: 'FlowBoard', assignee: 'TB', status: 'Done', priority: 'High' }
  ]);
  readonly query = signal('');
  readonly project = signal('');
  readonly projects = computed(() => [...new Set(this.tasks().map(task => task.project))].sort());
  readonly draft = signal<Pick<Task, 'id' | 'title' | 'status' | 'priority'> | null>(null);
  readonly announcement = signal('');
  readonly filteredTasks = computed(() => {
    const q = this.query().trim().toLowerCase();
    const project = this.project();
    return this.tasks().filter(task =>
      (!project || task.project === project) &&
      (!q || `${task.title} ${task.project} ${task.assignee}`.toLowerCase().includes(q))
    );
  });
  readonly completed = computed(() => this.tasks().filter(t => t.status === 'Done').length);
  readonly progress = computed(() => Math.round((this.completed() / this.tasks().length) * 100));

  updateQuery(value: string): void { this.query.set(value); }
  clearFilters(): void { this.query.set(''); this.project.set(''); }

  openEditor(task: Task, dialog: HTMLDialogElement): void {
    this.announcement.set('');
    this.draft.set({ id: task.id, title: task.title, status: task.status, priority: task.priority });
    dialog.showModal();
  }

  updateDraft(changes: Partial<Pick<Task, 'title' | 'status' | 'priority'>>): void {
    this.draft.update(draft => draft ? { ...draft, ...changes } : null);
  }

  saveEditor(dialog: HTMLDialogElement): void {
    const draft = this.draft();
    const title = draft?.title.trim();
    if (!draft || !title) return;
    this.tasks.update(tasks => tasks.map(task => task.id === draft.id ? { ...task, ...draft, title } : task));
    dialog.close();
    this.announcement.set(`Saved ${title}.`);
  }
  tasksFor(status: Status): Task[] { return this.filteredTasks().filter(task => task.status === status); }
  move(task: Task, direction: -1 | 1): void {
    const index = this.columns.indexOf(task.status);
    const next = this.columns[index + direction];
    if (!next) return;
    this.tasks.update(items => items.map(item => item.id === task.id ? { ...item, status: next } : item));
  }
}
