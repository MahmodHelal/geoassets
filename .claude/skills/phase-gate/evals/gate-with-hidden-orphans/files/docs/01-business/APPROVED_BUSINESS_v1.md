# Approved Business v1

## Features

### F-01 تسجيل أصل على الخريطة
Source: BR §إدارة الأصول | DEC-08
As an Admin or Field Surveyor, I want to add an asset with its location and photo so that it is inventoried.
- Given the required fields, When I save, Then the asset appears on the map.

### F-02 تحذير الأصول المتقاربة
Source: DEC-07
- Given an asset of the same category within 5 m, When I save, Then I see a warning with the nearby asset.

### F-03 تصدير الأصول إلى Excel
As an Admin, I want to export all assets to Excel so that I can share reports.
- Given assets exist, When I click Export, Then an .xlsx downloads.

### F-04 سجل تغييرات الحالة
Source: P-03
- Given an asset, When its status changes, Then the change is stored with user and date.

### F-05 دور موظف الحصر الميداني
Source: DEC-06
- Given a Field Surveyor, When they log in, Then they can add and edit assets but not categories or users.
