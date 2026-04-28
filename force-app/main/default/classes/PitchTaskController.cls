public with sharing class PitchTaskController {

    private static final String RT_DEVELOPER_NAME = 'Pitch_Proposal_Task';

    @AuraEnabled(cacheable=true)
    public static List<Task> getTasks(Id recordId) {
        return [
            SELECT Id, Subject, Status, Priority, ActivityDate,
                   OwnerId, Owner.Name, Blocked_Reason__c, Sort_Order__c, Description
            FROM Task
            WHERE WhatId = :recordId
              AND RecordType.DeveloperName = :RT_DEVELOPER_NAME
            ORDER BY Sort_Order__c NULLS LAST, ActivityDate ASC NULLS LAST, CreatedDate ASC
        ];
    }

  @AuraEnabled(cacheable=true)
public static List<Map<String, String>> getStatusOptions() {
    Set<String> allowed = new Set<String>{
        'Not Started', 'In Progress', 'Completed', 'Blocked'
    };

    List<Map<String, String>> options = new List<Map<String, String>>();

    for (Schema.PicklistEntry entry : Task.Status.getDescribe().getPicklistValues()) {
        if (entry.isActive() && allowed.contains(entry.getValue())) {
            options.add(new Map<String, String>{
                'label' => entry.getLabel(),
                'value' => entry.getValue()
            });
        }
    }
    return options;
}

    @AuraEnabled(cacheable=true)
    public static List<Map<String, String>> getPriorityOptions() {
        List<Map<String, String>> options = new List<Map<String, String>>();
        for (Schema.PicklistEntry entry : Task.Priority.getDescribe().getPicklistValues()) {
            if (entry.isActive()) {
                options.add(new Map<String, String>{ 'label' => entry.getLabel(), 'value' => entry.getValue() });
            }
        }
        return options;
    }

    @AuraEnabled
    public static Task createTask(String subject, Id ownerId, Date activityDate,
                                  String priority, Id whatId, String description, String status) {
        Id rtId = getRecordTypeId();
        Task t = new Task(
            Subject = subject,
            OwnerId = (ownerId != null ? ownerId : UserInfo.getUserId()),
            ActivityDate = activityDate,
            Priority = priority,
            WhatId = whatId,
            Description = description,
            Status = String.isNotBlank(status) ? status : 'Not Started',
            RecordTypeId = rtId
        );
        insert t;
        return [
            SELECT Id, Subject, Status, Priority, ActivityDate,
                   OwnerId, Owner.Name, Blocked_Reason__c, Sort_Order__c, Description
            FROM Task WHERE Id = :t.Id
        ];
    }

    @AuraEnabled
    public static void updateTaskStatus(Id taskId, String status, String blockedReason) {
        update new Task(
            Id = taskId,
            Status = status,
            Blocked_Reason__c = blockedReason
        );
    }

    @AuraEnabled
    public static void updateTask(Id taskId, String subject, Date activityDate,
                                  String priority, String blockedReason) {
        update new Task(
            Id = taskId,
            Subject = subject,
            ActivityDate = activityDate,
            Priority = priority,
            Blocked_Reason__c = blockedReason
        );
    }

    private static Id getRecordTypeId() {
        return [
            SELECT Id FROM RecordType
            WHERE DeveloperName = :RT_DEVELOPER_NAME AND SobjectType = 'Task'
            LIMIT 1
        ].Id;
    }
}