import { api, LightningElement } from 'lwc';
import { CloseActionScreenEvent } from 'lightning/actions';
import { NavigationMixin } from 'lightning/navigation';

export default class OpportunityPitchProposalLauncher extends NavigationMixin(
    LightningElement
) {
    @api recordId;
    selectedType;
    showFlow = false;
    errorMessage = '';

    typeOptions = [
        { label: 'Pitch', value: 'Pitch' },
        { label: 'Proposal', value: 'Proposal' }
    ];

    get inputVariables() {
        return [
            {
                name: 'recordId',
                type: 'String',
                value: this.recordId
            },
            {
                name: 'varT_SelectedType',
                type: 'String',
                value: this.selectedType
            }
        ];
    }

    handleTypeChange(event) {
        this.selectedType = event.detail.value;
        this.errorMessage = '';
    }

    handleNext() {
        if (!this.selectedType) {
            this.errorMessage = 'Select Pitch or Proposal to continue.';
            return;
        }

        this.showFlow = true;
    }

    handleStatusChange(event) {
        const { status, outputVariables } = event.detail;
        if (status !== 'FINISHED' && status !== 'FINISHED_SCREEN') {
            return;
        }

        const createdRecordId = this.getOutputVariableValue(
            outputVariables,
            'varT_CreatedRecordId'
        );

        this.dispatchEvent(new CloseActionScreenEvent());

        if (createdRecordId) {
            this[NavigationMixin.Navigate]({
                type: 'standard__recordPage',
                attributes: {
                    recordId: createdRecordId,
                    actionName: 'view'
                }
            });
        }
    }

    getOutputVariableValue(outputVariables, variableName) {
        const match = (outputVariables || []).find(
            (item) => item.name === variableName
        );
        return match ? match.value : null;
    }
}
