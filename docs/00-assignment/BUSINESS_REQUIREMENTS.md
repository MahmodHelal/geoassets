# GeoAssets — Geographic Asset Management System (Business Requirements)

> English translation of the requirements **as received**, with nothing added or removed. The official Arabic text is in [`original-ar/BUSINESS_REQUIREMENTS_AR.md`](original-ar/BUSINESS_REQUIREMENTS_AR.md) and is authoritative if the two differ. Section IDs (BR-x) are added only for traceability.

## BR-1 Business Overview
An organization responsible for managing public utilities wants a simple electronic system to inventory field assets, record their data and geographic locations, and track their condition.

## BR-2 Users
There are two types of users:
- **System Administrator:** can manage assets and their categories, and view all data and indicators.
- **Viewer:** can view assets, search for them and browse them on the map, without modifying them.

## BR-3 Asset Management
The system must allow assets to be registered and managed.

Each asset has the following data:
- Asset number.
- Asset name.
- Category.
- Status.
- Geographic location.
- Asset photo.
- Notes.
- Registration date.

Asset statuses:
- Good condition.
- Needs maintenance.
- Out of service.

The System Administrator must be able to add, edit and delete assets.

## BR-4 Asset Categories
The system must support managing asset categories, such as street-light poles, trees and signboards.

## BR-5 Interactive Map
An interactive map must allow:
- Setting the asset's geographic location when registering it.
- Displaying all assets on the map.
- Distinguishing assets by status.
- Showing an asset's data when it is selected.
- Search and filtering.
- Identifying geographically close assets, to avoid registering the same asset more than once.

## BR-6 Dashboard
A simple dashboard showing:
- Total number of assets.
- Number of assets by category.
- Number of assets by status.

## BR-7 General Requirements
- The system is a Web Application.
- It supports Arabic and English.
- It works on desktop computers and mobile phones through the browser.
- The system is intended for use within the Kingdom of Saudi Arabia.
- It is expected to initially serve 50 users and 10,000 assets.
- The user experience must be simple and easy.
- Data protection and user permissions must be taken into account.
