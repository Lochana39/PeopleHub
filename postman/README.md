# PeopleHub Postman collection

## Import
1. Open Postman and choose **Import**.
2. Select both JSON files in this folder (the collection and the environment).
3. Choose the **PeopleHub Local** environment at the top right.

## Run
1. Start the Spring Boot backend (http://localhost:8080) with the `dev` profile, so the demo data exists.
2. Open the collection and send requests folder by folder: Departments, Designations, Employees.
3. Compare each status code and response with the expected result in the request name or description.

## Notes
- The environment variable `baseUrl` points to the local backend.
- Tests that create data (POST) return 409 if you run them twice. Reset the database
  (see database/README or the TRUNCATE steps in the project docs) to start clean.
- Do not store real tokens or passwords in exported files.