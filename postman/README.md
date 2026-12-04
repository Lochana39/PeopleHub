# PeopleHub Postman collection

## Import
1. Open Postman and choose **Import**.
2. Select both JSON files in this folder (the collection and the environment).
3. Choose the **PeopleHub Local** environment at the top right.
4. In the environment, type your own password into the **Current value** of `seedPassword`
   (the password you set as SEED_PASSWORD when starting the backend).
   Never put real passwords or tokens into the Initial value column.

## Run
1. Start the Spring Boot backend on http://localhost:8080 with the `dev` profile,
   so the demo accounts and data exist.
2. Right-click a folder and choose **Run folder**. Each folder logs in as the roles it needs.
   The login scripts save the token in `accessToken`.
3. Open the results. Every request has test scripts; the collection also checks
   the response time and the standard error format.

## Folders (run in this order)
Authentication, Employees, Departments, Designations, Attendance, Leave Management,
Dashboard, Reports, Negative and Authorization Tests.

## Notes
- The collection creates a few QA records on each run (inactive employees and leave types).
- The Leave folder spends one day of the demo employee's annual leave per run.
- Tokens expire after 60 minutes. Send a login request again.
- Interactive API documentation: http://localhost:8080/swagger-ui.html