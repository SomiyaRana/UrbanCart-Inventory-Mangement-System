import { LightningElement, api, wire, track } from 'lwc';
import { refreshApex } from '@salesforce/apex';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

import getTasks from '@salesforce/apex/PitchTaskController.getTasks';
import createTask from '@salesforce/apex/PitchTaskController.createTask';
import updateTaskStatus from '@salesforce/apex/PitchTaskController.updateTaskStatus';
import updateTask from '@salesforce/apex/PitchTaskController.updateTask';

import getStatusOptions from '@salesforce/apex/PitchTaskController.getStatusOptions';
import getPriorityOptions from '@salesforce/apex/PitchTaskController.getPriorityOptions';

export default class CvPitchTaskBoard extends LightningElement {
    @api recordId;

    _wiredResult;
    _statusOptions = [];
    _priorityOptions = [];

    @track tasks = [];
    @track showAddForm = false;
    @track isLoading = false;
    @track isSaving = false;
    @track errorMessage = '';
    @track pendingBlockedReasons = {};

    newSubject = '';
    newOwnerId;
    newDueDate;
    newPriority = '';
    newStatus = '';
    newDescription = '';

    // ================= WIRE =================
    @wire(getTasks, { recordId: '$recordId' })
    wiredTasks(result) {
        this._wiredResult = result;
        if (result.data) {
            this.tasks = result.data.map(t => this._enrichTask(t));
            this.errorMessage = '';
        } else if (result.error) {
            this.errorMessage = result.error.body?.message || 'Failed to load tasks.';
        }
    }

    @wire(getStatusOptions)
    wiredStatus({ data }) {
        if (data) this._statusOptions = data;
    }

    @wire(getPriorityOptions)
    wiredPriority({ data }) {
        if (data) this._priorityOptions = data;
    }

    // ================= ENRICH =================
    _enrichTask(t) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const dueDate = t.ActivityDate ? new Date(t.ActivityDate + 'T00:00:00') : null;
        const isOverdue = dueDate && dueDate < today && t.Status !== 'Completed';

        const pendingReason = this.pendingBlockedReasons[t.Id];

        return {
            ...t,
            isOverdue,
            isBlocked: t.Status === 'Blocked',

            ownerName: t.Owner && t.Owner.Name ? t.Owner.Name : 'Unassigned',

            activityDateDisplay: t.ActivityDate || '—',
            taskUrl: `/lightning/r/Task/${t.Id}/view`,

            dueDateClass: isOverdue
                ? 'slds-col slds-size_2-of-12 slds-text-color_error'
                : 'slds-col slds-size_2-of-12',

            rowClass: isOverdue ? 'task-item task-item_overdue' : 'task-item',

            Blocked_Reason__c: pendingReason !== undefined
                ? pendingReason
                : (t.Blocked_Reason__c || ''),

            // ✨ EDIT FIELDS
            isEditing: false,
            editSubject: t.Subject,
            editDate: t.ActivityDate,
            editPriority: t.Priority,
            editBlockedReason: t.Blocked_Reason__c
        };
    }

    // ================= GROUP =================
    get taskGroups() {
        return this._statusOptions
            .map(opt => {
                const tasks = this.tasks.filter(t => t.Status === opt.value);
                return {
                    status: opt.value,
                    headerLabel: `${opt.label} (${tasks.length})`,
                    tasks,
                    hasTasks: tasks.length > 0
                };
            })
            .filter(g => g.hasTasks);
    }

    // ================= COUNTS =================
    get totalCount() { return this.tasks.length; }
    get completedCount() { return this.tasks.filter(t => t.Status === 'Completed').length; }
    get overdueCount() { return this.tasks.filter(t => t.isOverdue).length; }
    get blockedCount() { return this.tasks.filter(t => t.Status === 'Blocked').length; }
    get hasTasks() { return this.tasks.length > 0; }
    get hasNoTasks() { return this.tasks.length === 0; }

    get statusOptions() { return this._statusOptions; }
    get priorityOptions() { return this._priorityOptions; }

    // ================= ADD TASK =================
    handleAddTaskClick() {
        this.showAddForm = true;
    }

    handleCancelAdd() {
        this.showAddForm = false;
        this._resetForm();
    }

    handleSubjectChange(e) { this.newSubject = e.target.value; }
    handleOwnerChange(e) { this.newOwnerId = e.detail.recordId; }
    handleDueDateChange(e) { this.newDueDate = e.target.value; }
    handlePriorityChange(e) { this.newPriority = e.detail.value; }
    handleNewStatusChange(e) { this.newStatus = e.detail.value; }
    handleDescriptionChange(e) { this.newDescription = e.target.value; }

    async handleSaveTask() {
        if (!this.newSubject?.trim()) {
            this.errorMessage = 'Task name is required.';
            return;
        }

        this.isSaving = true;

        try {
            await createTask({
                subject: this.newSubject.trim(),
                ownerId: this.newOwnerId || null,
                activityDate: this.newDueDate || null,
                priority: this.newPriority,
                whatId: this.recordId,
                description: this.newDescription,
                status: this.newStatus
            });

            this.showAddForm = false;
            this._resetForm();

            await refreshApex(this._wiredResult);
            this._toast('Success', 'Task created', 'success');

        } catch (e) {
            this._toast('Error', e.body?.message, 'error');
        } finally {
            this.isSaving = false;
        }
    }

    // ================= STATUS =================
    async handleStatusChange(event) {
        const taskId = event.target.dataset.id;
        const newStatus = event.detail.value;

        if (newStatus === 'Blocked') {
            this.tasks = this.tasks.map(t =>
                t.Id === taskId ? { ...t, Status: 'Blocked' } : t
            );
            return;
        }

        try {
            await updateTaskStatus({
                taskId,
                status: newStatus,
                blockedReason: ''
            });

            await refreshApex(this._wiredResult);

        } catch (e) {
            this._toast('Error', 'Status update failed', 'error');
        }
    }

    // ================= BLOCKED =================
    handleBlockedReasonChange(e) {
        const taskId = e.target.dataset.id;
        const value = e.target.value;

        this.pendingBlockedReasons = {
            ...this.pendingBlockedReasons,
            [taskId]: value
        };
    }

    async handleBlockedReasonSave(e) {
        const taskId = e.target.dataset.id;
        const reason = e.target.value || '';

        if (!reason.trim()) {
            this._toast('Error', 'Blocked reason required', 'error');
            return;
        }

        await updateTaskStatus({
            taskId,
            status: 'Blocked',
            blockedReason: reason
        });

        await refreshApex(this._wiredResult);
    }

    // ================= ✨ EDIT =================
    handleEditClick(e) {
        const id = e.currentTarget.dataset.id;

        this.tasks = this.tasks.map(t => ({
            ...t,
            isEditing: t.Id === id ? !t.isEditing : false
        }));
    }

    handleEditChange(e) {
        const id = e.target.dataset.id;
        const label = e.target.label;
        const value = e.target.value;

        this.tasks = this.tasks.map(t => {
            if (t.Id === id) {
                if (label === 'Task Name') t.editSubject = value;
                if (label === 'Due Date') t.editDate = value;
                if (label === 'Priority') t.editPriority = value;
                if (label === 'Blocked Reason') t.editBlockedReason = value;
            }
            return t;
        });
    }

    handleEditCancel(e) {
        const id = e.target.dataset.id;

        this.tasks = this.tasks.map(t =>
            t.Id === id ? { ...t, isEditing: false } : t
        );
    }

    async handleEditSave(e) {
        const id = e.target.dataset.id;
        const t = this.tasks.find(x => x.Id === id);

        try {
            await updateTask({
                taskId: id,
                subject: t.editSubject,
                activityDate: t.editDate,
                priority: t.editPriority,
                blockedReason: t.editBlockedReason
            });

            await refreshApex(this._wiredResult);

            this._toast('Success', 'Task updated', 'success');

        } catch (err) {
            this._toast('Error', 'Update failed', 'error');
        }
    }

    // ================= COMMON =================
    _resetForm() {
        this.newSubject = '';
        this.newOwnerId = undefined;
        this.newDueDate = undefined;
        this.newPriority = '';
        this.newStatus = '';
        this.newDescription = '';
    }

    _toast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }
}