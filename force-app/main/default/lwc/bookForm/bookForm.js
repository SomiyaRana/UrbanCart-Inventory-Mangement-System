import { LightningElement, api } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class BookForm extends LightningElement {
    @api recordId;
   
    @api submitForm() {
        this.template
            .querySelector('lightning-record-edit-form')
            .submit();
    }
handleSubmit(event) {
    event.preventDefault(); 
    const fields = event.detail.fields;

    if (fields.somi__Stock__c === null || fields.somi__Stock__c === undefined) {
        this.showError('Stock is required');
        return;
    }

    if (!fields.somi__Title__c) {
        this.showError('Title is required');
        return;
    }

    if (!fields.somi__Genre__c) {
        this.showError('Genre is required');
        return;
    }

    if (fields.somi__Price__c === null || fields.somi__Price__c === undefined) {
        this.showError('Price is required');
        return;
    }

    if (fields.somi__Minimum_Stock__c === null || fields.somi__Minimum_Stock__c === undefined) {
        fields.somi__Minimum_Stock__c = 0;
    }

    this.template
        .querySelector('lightning-record-edit-form')
        .submit(fields);
}

    handleSuccess() {
        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Success',
                message: 'Book saved successfully!',
                variant: 'success'
            })
        );

        this.dispatchEvent(new CustomEvent('refresh'));
        this.dispatchEvent(new CustomEvent('close'));
    }
}