import { api, LightningElement } from 'lwc';
import {
    FlowAttributeChangeEvent,
    FlowNavigationNextEvent
} from 'lightning/flowSupport';

export default class FlowPitchProposalTypeSelector extends LightningElement {
    @api availableActions = [];
    @api selectedType;
    errorMessage = '';

    typeOptions = [
        { label: 'Pitch', value: 'Pitch' },
        { label: 'Proposal', value: 'Proposal' }
    ];

    get isNextDisabled() {
        return !this.selectedType;
    }

    handleTypeChange(event) {
        this.selectedType = event.detail.value;
        this.errorMessage = '';
        this.dispatchEvent(
            new FlowAttributeChangeEvent('selectedType', this.selectedType)
        );
    }

    handleNext() {
        if (this.isNextDisabled) {
            this.errorMessage = 'Select Pitch or Proposal to continue.';
            return;
        }

        this.dispatchEvent(new FlowNavigationNextEvent());
    }

    @api
    validate() {
        const isValid = Boolean(this.selectedType);
        return {
            isValid,
            errorMessage: isValid ? '' : 'Select Pitch or Proposal to continue.'
        };
    }
}
