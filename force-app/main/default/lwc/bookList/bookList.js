import { LightningElement, wire } from 'lwc';
import getBooks from '@salesforce/apex/BookController.getBooks';
import updateStock from '@salesforce/apex/BookController.updateStock';
import { refreshApex } from '@salesforce/apex';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import deleteBook from '@salesforce/apex/BookController.deleteBook';
import LightningConfirm from 'lightning/confirm';
// LMS
import { publish, MessageContext } from 'lightning/messageService';
import BOOK_UPDATE_CHANNEL from '@salesforce/messageChannel/BookUpdateChannel__c';

export default class BookList extends LightningElement {

    books;
    wiredResult;
    selectedBookId;
    showModal = false;
    isRefreshing = false;

    columns = [
        { label: 'Title', fieldName: 'somi__Title__c' },
        { label: 'Genre', fieldName: 'somi__Genre__c' },
        { label: 'Price', fieldName: 'somi__Price__c', type: 'currency' },

        // ✅ STOCK COLUMN WITH INLINE STYLE
        {
            label: 'Stock',
            fieldName: 'somi__Stock__c',
            type: 'number',
            cellAttributes: {
                style: { fieldName: 'stockStyle' }
            }
        },

        { label: 'Status', fieldName: 'status' },

        {
            type: 'action',
            typeAttributes: {
                rowActions: [
                    { label: 'Edit', name: 'edit' },
                    { label: 'Add Stock', name: 'add' },
                    { label: 'Reduce Stock', name: 'reduce' },
                    {label : 'Delete Book', name: 'delete'}
                ]
            }
        }
    ];

    @wire(MessageContext)
    messageContext;

    @wire(getBooks)
    wiredBooks(result) {
        this.wiredResult = result;

        if (result.data) {
            this.books = result.data.map(book => {

                
                const minStock = book.somi__Minimum_Stock__c || 0;
                const isLow = book.somi__Stock__c < minStock;

                return {
                    ...book,

                    // ✅ STATUS CHANGE
                    status: isLow
                        ? 'Unavailable'
                        : (book.somi__Stock__c > 0 ? 'Available' : 'Out of Stock'),

                    // ✅ INLINE STYLE (WORKS 100%)
                    stockStyle: isLow
                        ? 'background-color:#ffeaea; color:#c23934; font-weight:bold;'
                        : ''
                };
            });
        }
    }

    handleRowAction(event) {
        const actionName = event.detail.action.name;
        const row = event.detail.row;

        switch (actionName) {

            case 'edit':
                this.selectedBookId = row.Id;
                this.showModal = true;
                break;

            case 'add':
                this.updateStock(row.Id, 1);
                break;

            case 'reduce':
                this.updateStock(row.Id, -1);
                break;


            case 'delete':
             this.confirmAndDelete(row.Id);
             break;
        }
    }

    updateStock(bookId, change) {
        updateStock({ bookId, change })
            .then(() => {

                const message = change > 0 
                    ? 'Stock added successfully ' 
                    : 'Stock reduced successfully ';

                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Success',
                        message: message,
                        variant: 'success'
                    })
                );

                this.handleRefresh();
            })
            .catch(error => {
                console.error(error);

                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Error',
                        message: 'Something went wrong while updating stock',
                        variant: 'error'
                    })
                );
            });
    }


    async confirmAndDelete(bookId) {

    const result = await LightningConfirm.open({
        message: 'Are you sure you want to delete this book?',
        variant: 'header',
        label: 'Confirm Delete'
    });

    if (result) {
        this.deleteBookRecord(bookId);
    }
}

    deleteBookRecord(bookId) {
    deleteBook({ bookId })
        .then(() => {

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Success',
                    message: 'Book deleted successfully',
                    variant: 'success'
                })
            );

            // 🔄 refresh table + dashboard
            this.handleRefresh();

        })
        .catch(error => {
            console.error(error);

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Error',
                    message: 'Error deleting book',
                    variant: 'error'
                })
            );
        });
}

    handleRefresh() {
        if (this.isRefreshing) return;

        this.isRefreshing = true;

        if (this.wiredResult) {
            refreshApex(this.wiredResult)
                .then(() => {
                    publish(this.messageContext, BOOK_UPDATE_CHANNEL, {
                        message : 'BOOK_UPDATED'
                    });
                })
                .catch(error => {
                    console.error(error);
                })
                .finally(() => {
                    this.isRefreshing = false;
                });
        }
    }

    openNewForm() {
        this.selectedBookId = null;
        this.showModal = true;
    }

    handleClose() {
        this.showModal = false;
    }

    get modalTitle() {
        return this.selectedBookId ? 'Edit Book' : 'Add Book';
    }

    handleSave() {
        const form = this.template.querySelector('[data-id="bookForm"]');

        if (form) {
            form.submitForm();
        } else {
            console.error('Form not found');
        }
    }
}