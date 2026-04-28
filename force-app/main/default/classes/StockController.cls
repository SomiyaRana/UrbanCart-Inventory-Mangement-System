public with sharing class StockController {

    @AuraEnabled
    public static void transferStock(Id inventoryId, Integer quantity, Id destinationWarehouseId) {
        try {
            if (inventoryId == null || quantity == null || quantity <= 0 || destinationWarehouseId == null) {
                throw new AuraHandledException('Invalid input provided for stock transfer.');
            }
            Inventory_Settings__mdt setting = Inventory_Settings__mdt.getInstance('Default_Setting');
            Integer lowStockThreshold = 1;
            if (setting != null && setting.Low_Stock_Threshold__c != null) {
                lowStockThreshold = Integer.valueOf(setting.Low_Stock_Threshold__c);
            }
            somi__Inventory__c sourceInv = [
                SELECT Id, somi__Available_Quantity__c, somi__Reserved_Quantity__c,
                       somi__Product__c, somi__Warehouse__c
                FROM somi__Inventory__c
                WHERE Id = :inventoryId
                LIMIT 1
            ];
            if (sourceInv.somi__Warehouse__c == destinationWarehouseId) {
                throw new AuraHandledException('Cannot transfer stock to the same warehouse.');
            }
            if (sourceInv.somi__Available_Quantity__c < quantity) {
                throw new AuraHandledException('Not enough stock available for transfer.');
            }
            somi__Inventory__c destInv;
            List<somi__Inventory__c> destList = [
                SELECT Id, somi__Available_Quantity__c
                FROM somi__Inventory__c
                WHERE somi__Product__c = :sourceInv.somi__Product__c
                AND somi__Warehouse__c = :destinationWarehouseId
                LIMIT 1
            ];
            if (!destList.isEmpty()) {
                destInv = destList[0];
            } else {
                destInv = new somi__Inventory__c(
                    somi__Product__c = sourceInv.somi__Product__c,
                    somi__Warehouse__c = destinationWarehouseId,
                    somi__Available_Quantity__c = 0,
                    somi__Reserved_Quantity__c = 0,
                    somi__Reorder_Level__c = lowStockThreshold
                );
                insert destInv;
            }
            sourceInv.somi__Available_Quantity__c -= quantity;
            if (sourceInv.somi__Reserved_Quantity__c > sourceInv.somi__Available_Quantity__c) {
                sourceInv.somi__Reserved_Quantity__c = sourceInv.somi__Available_Quantity__c;
            }
            destInv.somi__Available_Quantity__c += quantity;
            List<sObject> updates = new List<sObject>{ sourceInv, destInv };
            update updates;
           somi__Stock_Movement__c movement = new somi__Stock_Movement__c(
            somi__Product__c = sourceInv.somi__Product__c,
            somi__Source_Warehouse__c = sourceInv.somi__Warehouse__c,
            somi__Destination_Warehouse__c = destinationWarehouseId,
    		somi__Required_Quantity__c = quantity,
    		somi__Movement_Type__c = 'TRANSFER',
    		somi__Physical_Asset__c = null,        
    		somi__Moved_By__c = UserInfo.getUserId(),
    		somi__Movement_Date__c = System.now(),
    		Name = 'Stock Transfer'               
);
            insert movement;
        } catch (Exception e) {
            throw new AuraHandledException('Stock transfer failed: ' + e.getMessage());
        }
    }
}