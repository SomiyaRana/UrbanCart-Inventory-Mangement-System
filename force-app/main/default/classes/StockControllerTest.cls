@isTest
public class StockControllerTest {

    static void setupData() {

        somi__Warehouse__c w1 = new somi__Warehouse__c(Name='Warehouse 1');
        somi__Warehouse__c w2 = new somi__Warehouse__c(Name='Warehouse 2');
        insert new List<somi__Warehouse__c>{w1, w2};

        somi__Product__c p = new somi__Product__c(Name='Product 1');
        insert p;

        somi__Inventory__c inv = new somi__Inventory__c(
            somi__Product__c = p.Id,
            somi__Warehouse__c = w1.Id,
            somi__Available_Quantity__c = 100,
            somi__Reserved_Quantity__c = 10,
            somi__Reorder_Level__c = 5
        );
        insert inv;
    }

    @isTest
    static void testTransferSuccess() {

        setupData();

        somi__Inventory__c inv = [SELECT Id, somi__Available_Quantity__c, somi__Product__c, somi__Warehouse__c FROM somi__Inventory__c LIMIT 1];
        somi__Warehouse__c w2 = [SELECT Id FROM somi__Warehouse__c WHERE Name='Warehouse 2' LIMIT 1];

        System.Test.startTest();
        StockController.transferStock(inv.Id, 20, w2.Id);
        System.Test.stopTest();

        somi__Inventory__c updatedSource = [SELECT somi__Available_Quantity__c FROM somi__Inventory__c WHERE Id=:inv.Id];
        System.assertEquals(80, updatedSource.somi__Available_Quantity__c);

        List<somi__Inventory__c> dest = [
            SELECT somi__Available_Quantity__c
            FROM somi__Inventory__c
            WHERE somi__Warehouse__c = :w2.Id
        ];
        System.assert(dest.size() > 0);

        List<somi__Stock_Movement__c> logs = [SELECT Id FROM somi__Stock_Movement__c];
        System.assertEquals(1, logs.size());
    }

    @isTest
    static void testSameWarehouseError() {

        setupData();

        somi__Inventory__c inv = [SELECT Id, somi__Warehouse__c FROM somi__Inventory__c LIMIT 1];

        try {
            System.Test.startTest();
            StockController.transferStock(inv.Id, 10, inv.somi__Warehouse__c);
            System.Test.stopTest();
            System.assert(false);
        } catch (Exception e) {
            System.assert(e.getMessage().contains('Cannot transfer'));
        }
    }

    @isTest
    static void testInsufficientStock() {

        setupData();

        somi__Inventory__c inv = [SELECT Id FROM somi__Inventory__c LIMIT 1];
        somi__Warehouse__c w2 = [SELECT Id FROM somi__Warehouse__c WHERE Name='Warehouse 2' LIMIT 1];

        try {
            System.Test.startTest();
            StockController.transferStock(inv.Id, 1000, w2.Id);
            System.Test.stopTest();
            System.assert(false);
        } catch (Exception e) {
            System.assert(e.getMessage().contains('Not enough stock'));
        }
    }

    @isTest
    static void testInvalidInput() {

        try {
            System.Test.startTest();
            StockController.transferStock(null, 0, null);
            System.Test.stopTest();
            System.assert(false);
        } catch (Exception e) {
            System.assert(e.getMessage().contains('Invalid input'));
        }
    }
}