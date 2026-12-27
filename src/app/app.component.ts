import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { newWorkspace, readWorkspace, saveWorkspace, STATUSES, Status, Task } from './board-storage';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  private readonly initial = readWorkspace();
  readonly columns = STATUSES;
  readonly tasks = signal(this.initial.workspace.tasks);
  readonly query = signal(this.initial.workspace.query);
  readonly project = signal(this.initial.workspace.project);
  readonly storageStatus = signal(this.initial.status);
  readonly storageMessage = computed(() => ({
    ready: 'Changes are saved in this browser.',
    saved: 'Saved on this device',
    recovered: 'Previous saved data could not be fully restored. Your next change will save this board.',
    unavailable: 'Browser storage is unavailable. Changes last only until reload.'
  })[this.storageStatus()]);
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

  private persist(): void {
    this.storageStatus.set(saveWorkspace({ tasks: this.tasks(), query: this.query(), project: this.project() }));
  }
  updateQuery(value: string): void { this.query.set(value.slice(0, 200)); this.persist(); }
  updateProject(value: string): void { this.project.set(value); this.persist(); }
  clearFilters(): void { this.query.set(''); this.project.set(''); this.persist(); }

  resetDemo(): void {
    const workspace = newWorkspace();
    this.tasks.set(workspace.tasks);
    this.query.set(workspace.query);
    this.project.set(workspace.project);
    this.persist();
    this.announcement.set('Demo board reset.');
  }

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
    if (!draft || !title || title.length > 100) return;
    this.tasks.update(tasks => tasks.map(task => task.id === draft.id ? { ...task, ...draft, title } : task));
    this.persist();
    dialog.close();
    this.announcement.set(`Saved ${title}.`);
  }
  tasksFor(status: Status): Task[] { return this.filteredTasks().filter(task => task.status === status); }
  move(task: Task, direction: -1 | 1): void {
    const index = this.columns.indexOf(task.status);
    const next = this.columns[index + direction];
    if (!next) return;
    this.tasks.update(items => items.map(item => item.id === task.id ? { ...item, status: next } : item));
    this.persist();
    this.announcement.set(`Moved ${task.title} to ${next}.`);
  }
}
