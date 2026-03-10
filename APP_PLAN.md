# Construction Management PWA - App Plan & Workflows

## 1. What is this App?
The Construction Management PWA (Progressive Web App) is a centralized, digital operations platform designed specifically for construction companies. It provides a mobile-friendly, role-based system to digitize and manage daily construction site activities, bridging the gap between field operations and back-office management.

## 2. What is its Use?
The core purpose of this application is to streamline reporting, resource requests, and financial approvals. By replacing paper-based reporting and fragmented messaging apps, the app provides:
*   **Real-time Site Visibility:** Allowing management to view daily progress, attendance, and site photos.
*   **Resource Management:** Tracking materials, machinery, and labor on a day-to-day basis.
*   **Streamlined Approvals:** Digitizing the workflow for Purchase Orders (POs) and Weekly Bills to ensure accountability and speed.
*   **Financial Tracking:** Giving the finance team and executives a clear, real-time dashboard of site expenses and transactions.

---

## 3. Detailed Role-Based Workflows

The application operates on a strict Role-Based Access Control (RBAC) system. The core roles are: **Site Engineer**, **Overseer**, **Finance**, **CEO**, **Admin**, and **Inventory**.

### A. Site Engineer (Field Level)
*The Site Engineer is on the ground and acts as the primary data entry point for daily site activities.*
*   **Daily Progress Report (DPR):** Fills out the DPR at the end of the day, detailing work done, labor attendance, and uploading site photo proof.
*   **Requests & Purchase Orders:** Creates requests for materials or machinery required for upcoming tasks.
*   **Bill Submission:** Uploads and submits weekly vendor or labor bills for initial processing.
*   **Workflow:** Submits data → Moves to 'Pending Review' status for the Overseer.

### B. Overseer (Management/Supervisory Level)
*Previously known as 'Manager', the Overseer is responsible for verifying field reports and acting as the first line of approval.*
*   **Verification:** Reviews and verifies DPRs submitted by the Site Engineer.
*   **PO & Request Approval:** Reviews material/machinery requests. Can reject, approve locally, or explicitly forward high-value Purchase Orders to Finance.
*   **Bill Forwarding:** Reviews submitted bills for accuracy. If correct, updates status to 'Forwarded' and sends them to the Finance department.
*   **Workflow:** Receives 'Pending' items → Updates status to 'Verified', 'Rejected', or 'Forwarded to Finance'.

### C. Finance (Financial & Accounting Level)
*The Finance role sits in the back office and controls the cash flow and final financial approvals.*
*   **Bill & PO Processing:** Receives bills and POs forwarded by the Overseer. 
*   **Final Approval:** Marks payments as 'Approved', 'Paid', or 'Requires Clarification'.
*   **Record Keeping:** Maintains visibility over all financial transactions across different sites.
*   **Workflow:** Receives 'Forwarded' items → Finalizes transaction → Updates status to 'Paid'/'Completed'.

### D. CEO (Executive Level)
*The CEO requires high-level insights without the clutter of granular data entry or operational bottlenecks.*
*   **View-Only Access:** Has overarching, read-only access to all dashboards.
*   **Macro Dashboard:** Views total cumulative expenses, site progress metrics, and overall company performance.
*   **Transaction History:** Can audit or quickly glance across the financial transaction history for all construction sites without the ability to modify or disrupt the operational workflow.

### E. Admin (System Maintenance)
*The Admin is the technical/system manager.*
*   **User Management:** Creates, updates, and manages user accounts and assigns roles.
*   **Master Data:** Manages the catalog of materials, machinery, and active construction sites to ensure the drop-downs used by Site Engineers remain accurate.

### F. Inventory (Material & Stock Management)
*The Inventory role is responsible for tracking materials, stock levels, inward/outward registers, and maintaining inventory health.*
*   **Stock Tracking:** Records incoming materials (Goods Receipt) against approved POs.
*   **Dispatch Management:** Tracks the outward flow of materials to specific sites or tasks.
*   **Inventory Audits:** Maintains accurate stock counts and flags low inventory levels to management or procurement teams.
*   **Workflow:** Receives POs ➔ Verifies received goods ➔ Updates central inventory log.

---

## 4. Combined Workflows (Cross-Role)

Below are the end-to-end lifecycles for the core actions in the app, showing how different roles interact:

### A. Material & Machinery Request Workflow
*   **1. Initiation (Site Engineer):** Creates a request for required materials or machinery.
*   **2. Verification (Overseer):** Reviews the request. If inappropriate, it is rejected. If approved, it is forwarded to Inventory.
*   **3. Stock Check (Inventory):** Reviews the approved request against current stock levels.
    *   *If in stock:* Inventory approves the allocation and dispatches materials to the site.
    *   *If out of stock:* Inventory triggers a material purchase request (PO) and forwards it to Finance.
*   **4. Financial Approval (Finance):** Reviews the new PO. If approved, payment is processed and the order is placed with the vendor.
*   **5. Goods Receipt (Inventory):** Vendor delivers the materials. Inventory logs the receipt into the system and fulfills the original site request.

### B. Daily Progress Report (DPR) Workflow
*   **1. Submission (Site Engineer):** Logs daily labor attendance, tasks completed, and uploads site photos at the end of the shift.
*   **2. Verification (Overseer):** Reviews the submitted DPR for accuracy. 
    *   *If incorrect:* Rejects it back to the Site Engineer with comments.
    *   *If correct:* Approves and locks the DPR.
*   **3. Executive Visibility (CEO):** The validated DPR data automatically feeds into the macro-dashboard for real-time project tracking.

### C. Weekly Bill & Expense Workflow
*   **1. Upload (Site Engineer):** Uploads vendor invoices or labor wage bills directly from the site.
*   **2. Initial Review (Overseer):** Cross-checks the bills against actual site delivery/work. Forwards valid bills to Finance.
*   **3. Payment Processing (Finance):** Verifies the forwarded bills against budgets and POs. Processes the payment and marks the bill status as 'Paid'.
*   **4. Auditing (CEO):** The completed transaction appears in the global transaction history for executive review.
