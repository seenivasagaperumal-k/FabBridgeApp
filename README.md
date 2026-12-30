# 📱 FabBridge Mobile App

React Native (Expo + TypeScript) mobile application for **FabBridge** — Smart MSME Manufacturing Collaboration Platform.

Connected to the **exact same Firebase backend** (`fabbridge-26216`) as the FabBridge web platform ([FABBRIGE](https://github.com/seenivasagaperumal-k/FABBRIGE)).

## ✨ Features

- **Role-Based Auth & Approval**: Customer, Company/Manufacturer, and Admin login with pending/rejected/suspended checks
- **Customer Portal**:
  - Dashboard with KPIs, quick actions, inline **Find Companies** search + rich **in-dashboard Company Details modal** (Call/Email, products with lightbox, services)
  - Full **Find Companies Directory** with specialization & Verified Only filters
  - **Post Requirement** with dynamic subcategories, optional camera/gallery Base64 image upload, and automatic smart notifications to matching approved companies
  - **Received Quotations** with atomic Firestore transaction Accept/Reject
- **Company / Manufacturer Portal**:
  - Dashboard, **Marketplace** with 11 categories & subcategory filtering, **Submit Quotation**, **Submitted Quotations**, **Products** CRUD (with Base64 images), **Services** CRUD
- **Live 8-Stage Manufacturing Tracking**: Real-time Firestore updates (`onSnapshot`) across all 8 stages
- **Admin Panel**: Approve, reject, suspend users/companies; inspect all requirements and quotations
- **Shared Screens**: Company Profile, Notifications (with live unread badge), Edit Profile, Settings

## 🚀 Getting Started

```bash
npm install
npx expo start
```

Scan the QR code with **Expo Go** on Android/iOS, or run:

```bash
npm run android
npm run ios
npm run web
```

## 🛠️ Stack

- Expo SDK 58 + React Native + TypeScript
- React Navigation (Native Stack + Bottom Tabs)
- Firebase v12+ (Auth with AsyncStorage persistence + Firestore)
- `expo-image-picker` & `expo-image-manipulator` (Base64 compression under Firestore 1 MB limit)
