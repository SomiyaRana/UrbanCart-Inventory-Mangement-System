import { LightningElement, wire } from 'lwc';
import getTotalBooks from '@salesforce/apex/BookDashboardController.getTotalBooks';
import getTotalStock from '@salesforce/apex/BookDashboardController.getTotalStock';
import getTotalSales from '@salesforce/apex/BookDashboardController.getTotalSales';
import { refreshApex } from '@salesforce/apex';

// LMS
import { subscribe, MessageContext, APPLICATION_SCOPE } from 'lightning/messageService';
import BOOK_UPDATE_CHANNEL from '@salesforce/messageChannel/BookUpdateChannel__c';

// Toast
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class BookDashboard extends LightningElement {

    totalBooks;
    totalStock;
    totalSales;

    wiredBooksResult;
    wiredStockResult;
    wiredSalesResult;

    subscription;

    @wire(MessageContext)
    messageContext;

    // 📊 Data wires
    @wire(getTotalBooks)
    wiredBooks(result) {
        this.wiredBooksResult = result;
        if (result.data) {
            this.totalBooks = result.data;
        }
    }

    @wire(getTotalStock)
    wiredStock(result) {
        this.wiredStockResult = result;
        if (result.data) {
            this.totalStock = result.data;
        }
    }

    @wire(getTotalSales)
    wiredSales(result){
        this.wiredSalesResult = result;
        if (result.data) {
            this.totalSales = result.data;
        }
    }


    // 🔥 Subscribe when component loads
    
    connectedCallback() {
    if (!this.subscription) {
        this.subscription = subscribe(
            this.messageContext,
            BOOK_UPDATE_CHANNEL,
            (message) => {
                this.handleMessage(message);
            },
            { scope: APPLICATION_SCOPE } // ⭐ 
        );
    }
}

    handleMessage(message) {
        if (message.message === 'BOOK_UPDATED') {
            this.refreshDashboard();
        }
    }

    // 🔄 Refresh all dashboard data
   refreshDashboard() {
    Promise.all([
        refreshApex(this.wiredBooksResult),
        refreshApex(this.wiredStockResult),
        refreshApex(this.wiredSalesResult)
    ]);
}

    get formattedSales() {
        return this.totalSales
            ? new Intl.NumberFormat('en-IN').format(this.totalSales)
            : 0;
    }
}