public with sharing class InventoryDashboardController {

    @AuraEnabled(cacheable=true)
    public static List<somi__Warehouse__c> getWarehouses(){
        return [
            SELECT Id, Name, somi__Location__c, somi__Capacity__c 
            FROM somi__Warehouse__c
        ];
    }
    @AuraEnabled(cacheable=true)
    public static List<somi__Product__c> getProducts(){
        return [
            SELECT Id, Name, somi__SKU__c, somi__Category__c 
            FROM somi__Product__c
        ];
    }
    @AuraEnabled(cacheable=true)
    public static List<somi__Inventory__c> getInventory(){
        return [
            SELECT Id, Name, somi__Available_Quantity__c, somi__Reserved_Quantity__c, somi__Reorder_Level__c,
                   somi__Product__r.Name, somi__Warehouse__r.Name
            FROM somi__Inventory__c
        ];
    }
    @AuraEnabled(cacheable=true)
    public static List<somi__Asset_Product__c> getAssetProducts(){
        return [
            SELECT Id, Name, somi__Required_Quantity__c,
                   somi__Product__r.Name, somi__Physical_Asset__r.Name
            FROM somi__Asset_Product__c
        ];
    }
    @AuraEnabled(cacheable=true)
    public static List<somi__Stock_Movement__c> getStockMovements(){
        return [
            SELECT Id,
                   somi__Product__r.Name,
                   somi__Source_Warehouse__r.Name,
                   somi__Destination_Warehouse__r.Name,
                   somi__Required_Quantity__c,
                   somi__Movement_Date__c,
                   somi__Moved_By__r.Name,
           		   somi__Movement_Type__c,
				   somi__Physical_Asset__r.Name
            FROM somi__Stock_Movement__c
            ORDER BY CreatedDate DESC
        ];
    }
}