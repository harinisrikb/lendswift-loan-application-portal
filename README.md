# LendSwift Loan Application Portal

## Overview

LendSwift Loan Application Portal is a responsive frontend application that simulates a digital loan application process. The application guides users through an 8-step workflow for submitting a loan application, including personal information, KYC verification, employment details, document uploads, and final review before submission.

The project focuses on creating a clean, user-friendly interface with client-side validation and responsive design.

---

## Features

- Multi-step loan application workflow (8 steps)
- Personal, Home, and Business loan selection
- PAN and Aadhaar validation (simulation)
- Address information with PIN code validation
- Employment and income details
- Conditional co-applicant section
- Document upload with preview
- Electronic signature capture
- Loan eligibility summary
- Responsive design for desktop and mobile devices
- Client-side form validation
- Progress tracking throughout the application

---

## Technology Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- React Hook Form
- Zod
- Lucide React

---

## Project Structure

```
src/
├── components/
│   ├── common/
│   ├── layout/
│   └── steps/
├── hooks/
├── utils/
├── assets/
├── App.tsx
└── main.tsx
```

---

## Installation

Clone the repository and install the required dependencies.

```bash
npm install
```

Start the development server.

```bash
npm run dev
```

Open the application using the local development URL displayed in the terminal.

---

## Application Workflow

1. Loan Type Selection
2. Personal Information
3. KYC Verification
4. Address Information
5. Employment & Income Details
6. Co-Applicant Information
7. Document Upload
8. Review & Final Submission

---

## Validation

The application includes client-side validation for:

- Required fields
- PAN format
- Aadhaar format
- Email address
- Mobile number
- Employment details
- Document uploads
- Digital signature

---

## Notes

- PAN and Aadhaar verification are simulated for demonstration purposes.
- Document upload and loan approval are frontend simulations.
- This project does not require a backend server for demonstration.

---

## License

This project was developed for educational and demonstration purposes.