@isTest
public class InventoryDashboardControllerTest {

    @isTest
    static void testAllMethods() {
        // -------- TEST DATA --------
        somi__Warehouse__c w = new somi__Warehouse__c(
            Name='Warehouse A',
            somi__Location__c='Delhi',
            somi__Capacity__c=1000
        );
        insert w;

        somi__Product__c p = new somi__Product__c(
            Name='Product A',
            somi__SKU__c='SKU123',
            somi__Category__c='Electronics'
        );
        insert p;

        somi__Inventory__c inv = new somi__Inventory__c(
            somi__Product__c = p.Id,
            somi__Warehouse__c = w.Id,
            somi__Available_Quantity__c = 50,
            somi__Reserved_Quantity__c = 5,
            somi__Reorder_Level__c = 10
        );
        insert inv;

        somi__Physical_Asset__c asset = new somi__Physical_Asset__c(Name='Machine A');
        insert asset;

        somi__Asset_Product__c ap = new somi__Asset_Product__c(
            somi__Product__c = p.Id,
            somi__Physical_Asset__c = asset.Id,
            somi__Required_Quantity__c = 2
        );
        insert ap;

        somi__Stock_Movement__c sm = new somi__Stock_Movement__c(
            somi__Product__c = p.Id,
            somi__Source_Warehouse__c = w.Id,
            somi__Destination_Warehouse__c = w.Id,
            somi__Required_Quantity__c = 5,
            somi__Movement_Date__c = System.now(),
            somi__Moved_By__c = UserInfo.getUserId()
        );
        insert sm;

        // TEST METHODS 
        System.Test.startTest();

        List<somi__Warehouse__c> warehouses = InventoryDashboardController.getWarehouses();
        System.assert(warehouses.size() > 0);

        List<somi__Product__c> products = InventoryDashboardController.getProducts();
        System.assert(products.size() > 0);

        List<somi__Inventory__c> inventory = InventoryDashboardController.getInventory();
        System.assert(inventory.size() > 0);

        List<somi__Asset_Product__c> assetProducts = InventoryDashboardController.getAssetProducts();
        System.assert(assetProducts.size() > 0);

        List<somi__Stock_Movement__c> movements = InventoryDashboardController.getStockMovements();
        System.assert(movements.size() > 0);

        System.Test.stopTest();
    }
}