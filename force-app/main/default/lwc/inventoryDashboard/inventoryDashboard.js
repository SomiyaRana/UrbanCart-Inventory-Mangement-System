import { LightningElement, wire, track } from 'lwc';
import { refreshApex } from '@salesforce/apex';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

import getWarehouses from '@salesforce/apex/InventoryDashboardController.getWarehouses';
import getInventory from '@salesforce/apex/InventoryDashboardController.getInventory';
import getStockMovements from '@salesforce/apex/InventoryDashboardController.getStockMovements';
import transferStock from '@salesforce/apex/StockController.transferStock';

export default class InventoryDashboard extends LightningElement {

    warehouses = [];
    inventory = [];
    movements = [];

    wiredInventoryResult;
    wiredMovementResult;

    @track showModal = false;
    @track selectedRow = {};

    quantity = null;
    destinationWarehouseId = null;

    // FILTER VARIABLES
    selectedType = 'ALL';
    allMovements = [];

    //  SUMMARY
    get totalWarehouses() {
        return this.warehouses?.length || 0;
    }

    get totalProducts() {
        return new Set(this.inventory.map(i => i.productName)).size;
    }

    get lowStockCount() {
        return this.inventory.filter(i => i.available < i.reorder).length;
    }

    get lowStockItems() {
        return this.inventory.filter(i => i.available < i.reorder);
    }

    // TABLE COLUMNS
    inventoryColumns = [
        { label: 'Product', fieldName: 'productName' },
        { label: 'Warehouse', fieldName: 'warehouseName' },
        { label: 'Available', fieldName: 'available' },
        { label: 'Reserved', fieldName: 'reserved' },
        { label: 'Reorder Level', fieldName: 'reorder' },
        {
            label: 'Status',
            fieldName: 'status',
            cellAttributes: {
                class: { fieldName: 'statusClass' },
                iconName: { fieldName: 'statusIcon' },
                iconPosition: 'left'
            }
        },
        {
            type: 'action',
            typeAttributes: { rowActions: this.getRowActions }
        }
    ];

    movementColumns = [
        { label: 'Product', fieldName: 'product' },
        { label: 'Type', fieldName: 'type' },
        { label: 'Asset', fieldName: 'asset' },
        { label: 'From', fieldName: 'source' },
        { label: 'To', fieldName: 'destination' },
        { label: 'Quantity', fieldName: 'quantity' },
        { label: 'Moved By', fieldName: 'user' },
        { label: 'Date', fieldName: 'formattedDate' }
    ];

    //DATA

    @wire(getWarehouses)
    wiredWarehouses({ data }) {
        if (data) this.warehouses = data;
    }

    @wire(getInventory)
    wiredInventory(result) {
        this.wiredInventoryResult = result;

        if (result.data) {
            this.inventory = result.data.map(item => {
                let available = item.somi__Available_Quantity__c;
                let reorder = item.somi__Reorder_Level__c;
                let isLow = available < reorder;

                return {
                    Id: item.Id,
                    productName: item.somi__Product__r?.Name,
                    warehouseName: item.somi__Warehouse__r?.Name,
                    available,
                    reserved: item.somi__Reserved_Quantity__c,
                    reorder,
                    status: isLow ? 'Low Stock' : 'OK',
                    statusClass: isLow ? 'low-badge' : 'ok-badge',
                    statusIcon: isLow ? 'utility:warning' : 'utility:success'
                };
            });
        }
    }

    @wire(getStockMovements)
    wiredMovements(result) {
        this.wiredMovementResult = result;

        if (result.data) {

            this.allMovements = result.data.map(item => ({
                Id: item.Id,
                product: item.somi__Product__r?.Name,
                type: item.somi__Movement_Type__c,
                asset: item.somi__Physical_Asset__r?.Name || '—',
                source: item.somi__Source_Warehouse__r?.Name || '—',
                destination: item.somi__Movement_Type__c === 'OUT'
                    ? 'Consumed'
                    : (item.somi__Destination_Warehouse__r?.Name || '—'),
                quantity: item.somi__Required_Quantity__c,
                user: item.somi__Moved_By__r?.Name,
                formattedDate: new Date(item.somi__Movement_Date__c).toLocaleString('en-IN')
            }));

            //  APPLY FILTER
            this.filterMovements();
        }
    }

    //FILTER 

    filterMovements() {
        if (this.selectedType === 'ALL') {
            this.movements = this.allMovements;
        } else {
            this.movements = this.allMovements.filter(
                m => m.type === this.selectedType
            );
        }
    }

    handleTypeChange(event) {
        this.selectedType = event.detail.value;
        this.filterMovements();
    }

    get typeOptions() {
        return [
            { label: 'All', value: 'ALL' },
            { label: 'IN', value: 'IN' },
            { label: 'OUT', value: 'OUT' },
            { label: 'TRANSFER', value: 'TRANSFER' }
        ];
    }

    // ACTIONS 

    getRowActions(row, doneCallback) {
        doneCallback([
            {
                label: 'Transfer',
                name: 'transfer',
                disabled: row.available <= 0
            }
        ]);
    }

    handleRowAction(event) {
        const row = event.detail.row;

        if (row.available <= 0) {
            this.showToast('Error', 'No stock available', 'error');
            return;
        }

        this.selectedRow = row;
        this.showModal = true;
    }

    handleQtyChange(e) {
        this.quantity = Number(e.target.value);
    }

    handleWarehouseChange(e) {
        this.destinationWarehouseId = e.detail.value;
    }

    closeModal() {
        this.showModal = false;
    }

    // TRANSFER 

    handleTransfer() {

        if (!this.quantity || this.quantity <= 0) {
            this.showToast('Error', 'Enter valid quantity', 'error');
            return;
        }

        if (!this.destinationWarehouseId) {
            this.showToast('Error', 'Select warehouse', 'error');
            return;
        }

        transferStock({
            inventoryId: this.selectedRow.Id,
            quantity: this.quantity,
            destinationWarehouseId: this.destinationWarehouseId
        })
            .then(() => {
                this.showModal = false;
                this.showToast('Success', 'Transfer successful', 'success');

                return Promise.all([
                    refreshApex(this.wiredInventoryResult),
                    refreshApex(this.wiredMovementResult)
                ]);
            })
            .catch(e => {
                this.showToast('Error', e.body?.message, 'error');
            });
    }

    //  UTILS 

    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }

    get warehouseOptions() {
        return this.warehouses.map(w => ({
            label: w.Name,
            value: w.Id
        }));
    }
}