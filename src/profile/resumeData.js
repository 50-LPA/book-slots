// Resume builder suggestion data: technology profiles and every ready-made list the editor offers.
// Plain data, safe to edit: adding a skill, city or degree here is enough for it to show up in the editor.
/* ---------- ready-made choices (suggestions only: every field still takes free text) ---------- */
// Each profile technology (options.js TECH) → designation, technical skill groups, a summary point and job duties.
// A candidate with several technologies gets the groups merged (same category → skills joined, no repeats).
// dev: false = not a coding role, so the standard Version Control / Project Mgmt / SDLC groups are not added.
const g = (o) => Object.entries(o).map(([cat, items]) => ({ cat, items }))
export const TECH_PROFILES = {
  Python: { role: 'Python Developer', skills: g({
    Programming: 'Python 3, SQL', Frameworks: 'Django 5, Django REST Framework, FastAPI, Flask', 'APIs & Security': 'REST, JWT, OAuth 2.0',
    Databases: 'MySQL 8+, PostgreSQL, MongoDB', ORM: 'SQLAlchemy, Django ORM', 'Cache & Queues': 'Redis, Celery, RabbitMQ',
    'Data & Analytics': 'Pandas, NumPy', Architectures: 'Monolithic, Microservices', 'Unit Testing': 'Pytest, unittest', 'API Testing': 'Postman, Swagger',
    DevOps: 'Docker', 'CI/CD': 'GitHub Actions', AWS: 'EC2, Lambda, S3, SQS, RDS' }),
    summary: 'Expertise in Python, Django, FastAPI and building secure, scalable REST APIs.',
    duties: ['Developed REST APIs using Django REST Framework and FastAPI.', 'Built background tasks and schedulers with Celery and Redis.',
      'Designed database models and optimized queries with SQLAlchemy and Django ORM.', 'Wrote unit tests with Pytest, raising code coverage to 80%.'] },
  '.NET': { role: '.NET Developer', skills: g({
    Programming: 'C#, SQL', Frameworks: 'ASP.NET Core, .NET 8, Web API, MVC', 'APIs & Security': 'REST, JWT, OAuth 2.0',
    Databases: 'MS SQL Server', ORM: 'Entity Framework Core, Dapper, LINQ',
    'Microsoft Azure': 'App Service, Azure SQL, Azure Functions, Blob Storage, Active Directory', Architectures: 'Monolithic, Microservices',
    'Unit Testing': 'NUnit, xUnit, Moq', 'API Testing': 'Postman, Swagger', 'CI/CD': 'Azure DevOps, GitHub Actions', Tools: 'Visual Studio, SSMS' }),
    summary: 'Expertise in C#, ASP.NET Core, Entity Framework Core and Microsoft Azure.',
    duties: ['Developed RESTful Web APIs using ASP.NET Core and C#.', 'Implemented data access with Entity Framework Core and SQL Server.',
      'Deployed applications to Azure App Service using Azure DevOps pipelines.', 'Wrote unit tests with NUnit and xUnit, raising code coverage to 80%.'] },
  PHP: { role: 'PHP Developer', skills: g({
    Programming: 'PHP 8, JavaScript, SQL', Frameworks: 'Laravel, CodeIgniter', CMS: 'WordPress', Databases: 'MySQL, MariaDB', ORM: 'Eloquent',
    'APIs & Security': 'REST, JWT', Frontend: 'HTML5, CSS3, jQuery, Bootstrap 5', 'Unit Testing': 'PHPUnit', 'API Testing': 'Postman',
    'Web Servers': 'Apache, Nginx' }),
    summary: 'Expertise in PHP, Laravel, MySQL and building dynamic web applications.',
    duties: ['Developed web applications and REST APIs using Laravel.', 'Built and customised WordPress themes and plugins.',
      'Designed MySQL schemas and optimized queries, reducing page load time by 30%.', 'Integrated payment gateways and third-party APIs.'] },
  'App Support': { role: 'Technical Support Engineer', dev: false, skills: g({
    'Operating Systems': 'Windows 10/11, Windows Server, Linux', Networking: 'TCP/IP, DNS, DHCP, LAN/WAN, VPN',
    'Tools': 'Active Directory, Microsoft 365, Remote Desktop', 'Ticketing Tools': 'ServiceNow, Jira Service Desk, Freshdesk',
    Hardware: 'Desktop & Laptop Troubleshooting, Printers', 'ITIL': 'Incident, Problem and Change Management' }),
    summary: 'Expertise in troubleshooting hardware, software and network issues with a customer-first approach.',
    duties: ['Resolved 30+ L1/L2 hardware, software and network tickets per week within SLA.', 'Managed user accounts and access in Active Directory.',
      'Handled tickets in ServiceNow and maintained the knowledge base.', 'Installed and configured systems, printers and software.'] },
  'Business Analyst': { role: 'Business Analyst', dev: false, skills: g({
    Analysis: 'Requirement Gathering, Gap Analysis, Process Mapping, Stakeholder Management', Documentation: 'BRD, FRD, SRS, User Stories, Use Cases',
    Tools: 'Jira, Confluence, MS Visio, Balsamiq, Figma', Data: 'SQL, Advanced Excel, Power BI', SDLC: 'Agile, Scrum, Waterfall' }),
    summary: 'Expertise in requirement gathering, documentation and bridging business and technical teams.',
    duties: ['Gathered and documented business requirements (BRD, FRD, user stories).', 'Conducted stakeholder meetings and gap analysis.',
      'Created process flows and wireframes.', 'Supported UAT and sprint planning, reducing requirement rework by 25%.'] },
  'Data Engineering': { role: 'Data Engineer', skills: g({
    Programming: 'Python, SQL, PySpark', 'Big Data': 'Apache Spark, Hadoop, Apache Kafka', 'ETL & Orchestration': 'Apache Airflow, AWS Glue, Azure Data Factory',
    'Data Warehouse': 'Snowflake, Amazon Redshift, Google BigQuery', Databases: 'PostgreSQL, MySQL, MongoDB', 'Data & Analytics': 'Pandas, NumPy, Power BI',
    AWS: 'S3, Glue, EMR, Redshift, Lambda' }),
    summary: 'Expertise in building ETL pipelines, data warehouses and big data processing with Spark.',
    duties: ['Built ETL pipelines with PySpark and Apache Airflow.', 'Designed data models in the data warehouse.',
      'Processed large datasets with Apache Spark.', 'Processed 1M+ records daily with data validation and monitoring.'] },
  'Manual & Automation Testing': { role: 'Automation Test Engineer', dev: false, skills: g({
    'Manual Testing': 'Functional, Regression, Smoke, Sanity, UAT', 'Automation': 'Selenium WebDriver, TestNG, Cucumber (BDD)',
    'API Testing': 'Postman, Rest Assured', Languages: 'Java, SQL', 'Tools': 'Jira, TestRail, Jenkins, Git' }),
    summary: 'Expertise in manual and automation testing, writing clear test cases and catching defects early in the SDLC.',
    duties: ['Wrote and executed test cases and test scenarios from requirements.', 'Automated regression suites with Selenium WebDriver and TestNG, cutting test time by 60%.',
      'Tested REST APIs with Postman and Rest Assured.', 'Logged and tracked defects in Jira through to closure.'] },
  DevOps: { role: 'DevOps Engineer', skills: g({
    Cloud: 'AWS, Microsoft Azure, GCP', AWS: 'EC2, S3, IAM, VPC, EKS, RDS, CloudWatch', Containers: 'Docker, Kubernetes, Helm',
    IaC: 'Terraform, Ansible, CloudFormation', 'CI/CD': 'Jenkins, GitHub Actions, Azure DevOps, GitLab CI', Monitoring: 'Prometheus, Grafana, ELK Stack',
    Scripting: 'Bash, Python, PowerShell', 'Operating Systems': 'Linux (Ubuntu, RHEL)', 'Web Servers': 'Nginx, Apache' }),
    summary: 'Expertise in CI/CD, containerisation, infrastructure as code and cloud platforms (AWS, Azure, GCP).',
    duties: ['Built and maintained CI/CD pipelines with Jenkins and GitHub Actions.', 'Containerised applications with Docker and deployed them on Kubernetes.',
      'Provisioned cloud infrastructure with Terraform.', 'Set up monitoring and alerting with Prometheus and Grafana, maintaining 99.9% uptime.'] },
}
export const BACKEND_TECH = ['Python', '.NET', 'PHP']
export const DESIGNATIONS = [...new Set([...Object.values(TECH_PROFILES).map((p) => p.role),
  'Software Engineer', 'Sr. Software Engineer', 'Software Developer', 'Jr. Software Engineer', 'Associate Software Engineer',
  'Full Stack Developer', 'Senior Fullstack Developer', 'Frontend Developer', 'Backend Developer', 'Angular Developer',
  'Application Developer', 'QA Engineer', 'Automation Test Engineer', 'Cloud Engineer', 'Data Analyst', 'Tech Lead', 'Team Lead', 'Project Manager'])]
// Ready points (summary, responsibilities, contributions, achievements) follow ATS conventions: an action verb or a
// strong noun first, the stack's own keywords, a number where it fits, no "I/my". {placeholders} are filled from the
// resume's stack (readyLines in resume.js); a line whose placeholder the stack has no skill for is left out.
// {dev} = only for coding stacks. Numbers are typical figures: the candidate adjusts them to their own.
export const SUMMARY_LINES = [
  '{dev}Proficient in {lang}, {fw} and {db}, with hands-on experience across the complete SDLC.',
  '{dev}Experienced in deploying and maintaining applications on {cloud} using {ci} pipelines.',
  '{dev}Skilled in writing clean, testable code with {test} and conducting peer code reviews.',
  '{dev}Hands-on with REST APIs, microservices and cloud-native deployments.',
  'Strong in requirement analysis, technical documentation and production troubleshooting.',
  'Experienced in collaborating with clients, business stakeholders and cross-functional teams.',
  'Well versed in Agile Scrum methodology and the complete SDLC.',
  'Quick learner with strong analytical and problem-solving skills.',
]
// Skill category → typical skills; picking a category fills the first set when its skills are empty.
export const SKILL_SETS = {
  Programming: ['Python 3, JavaScript, TypeScript, SQL', 'Java, SQL', 'C#, SQL', 'PHP, JavaScript, SQL'],
  Design: ['Bootstrap 5, Tailwind CSS', 'Bootstrap 5, Tailwind CSS, Material UI', 'Figma, Adobe XD'],
  Frontend: ['React.js', 'React.js, Redux, Next.js', 'Angular, TypeScript', 'HTML5, CSS3, JavaScript'],
  Backend: ['Python 3', 'Node.js, Express.js', 'Java, Spring Boot', '.NET 8 Web API', 'PHP, Laravel'],
  Frameworks: ['Django 5, FastAPI', 'Django 5, FastAPI, Flask', 'Spring Boot, Hibernate', 'ASP.NET Core', 'Laravel, CodeIgniter', 'Express.js, NestJS'],
  'APIs & Security': ['REST, JWT', 'REST, GraphQL, JWT, OAuth 2.0'],
  Databases: ['MySQL 8+, PostgreSQL', 'MySQL 8+, PostgreSQL, MongoDB', 'MS SQL Server', 'Oracle, MySQL'],
  ORM: ['SQLAlchemy', 'SQLAlchemy, Django ORM', 'Hibernate, JPA', 'Entity Framework Core', 'Sequelize, Prisma'],
  'Cache & Queues': ['Redis', 'Redis, RabbitMQ, Celery', 'Redis, Kafka', 'Redis, AWS SQS'],
  Architectures: ['Monolithic, Microservices', 'Monolithic, Microservices, Event-driven'],
  'API Testing': ['Postman, Swagger'],
  'Unit Testing': ['Pytest', 'JUnit, Mockito', 'NUnit, xUnit', 'Jest', 'PHPUnit'],
  DevOps: ['Docker', 'Docker, Kubernetes', 'Docker, Kubernetes, Nginx'],
  'CI/CD': ['GitHub Actions', 'GitHub Actions, Jenkins', 'Azure DevOps', 'GitLab CI'],
  AWS: ['EC2, Lambda, S3, SQS, RDS', 'EC2, Lambda, S3, SQS, RDS, CloudWatch'],
  'Microsoft Azure': ['App Service, Azure SQL, Functions', 'App Service, Azure SQL, Functions, Active Directory'],
  GCP: ['Compute Engine, Cloud Run, Cloud SQL'],
  Scripting: ['Bash', 'Bash, PowerShell'],
  'Version Control': ['GitHub, GitLab', 'GitHub, GitLab, Bitbucket'],
  'Project Mgmt': ['Jira, Trello', 'Jira, Trello, Remedy', 'Jira, Confluence'],
  SDLC: ['Agile, Scrum, Kanban', 'Agile, Scrum, Waterfall, Kanban'],
  'Data & Analytics': ['Pandas, NumPy', 'Pandas, NumPy, Power BI', 'Apache Spark, Airflow'],
  Security: ['OWASP, Burp Suite, Nmap', 'Wireshark, Metasploit, Kali Linux'],
  Tools: ['VS Code, PyCharm', 'IntelliJ IDEA, Eclipse', 'Visual Studio'],
  'Operating Systems': ['Windows, Linux (Ubuntu)'],
}
// Every new resume starts with these (after the profile's technologies).
export const DEFAULT_SKILLS = ['Version Control', 'Project Mgmt', 'SDLC'].map((cat) => ({ cat, items: SKILL_SETS[cat][0] }))
export const RESPONSIBILITIES = [
  '{dev}Developed scalable applications using {lang} and {fw} from requirements to production.',
  '{dev}Designed and built secure REST APIs with {fw}, integrating 5+ third-party services.',
  '{dev}Optimized {db} queries and indexes, reducing response times by 30%.',
  '{dev}Implemented caching and background jobs with {cache}, improving throughput by 25%.',
  '{dev}Wrote unit tests with {test}, raising code coverage to 80%.',
  '{dev}Automated build and deployment pipelines with {ci}, cutting release time by 40%.',
  '{dev}Deployed and monitored applications on {cloud} with 99.9% uptime.',
  '{dev}Managed source code, branching and pull requests with {vcs}.',
  '{dev}Conducted code reviews and mentored 3 junior developers on best practices.',
  'Collaborated with clients and cross-functional teams to gather requirements and deliver on schedule.',
  'Resolved 50+ production issues through root-cause analysis and timely fixes.',
  'Documented technical designs, workflows and release notes for the team.',
  'Participated in Agile Scrum ceremonies: sprint planning, daily stand-ups and retrospectives.',
]
export const CONTRIBUTIONS = [
  '{dev}Developed backend services and REST APIs using {lang} and {fw}.',
  '{dev}Built responsive UI screens and reusable components using {front}.',
  '{dev}Designed {db} schemas and data models for core modules.',
  '{dev}Implemented secure authentication and role-based access control.',
  '{dev}Integrated third-party APIs and payment gateways.',
  '{dev}Optimized API performance, reducing average response time by 30%.',
  '{dev}Wrote unit tests with {test}, achieving 80% code coverage.',
  '{dev}Deployed services on {cloud} using {ci} pipelines.',
  'Automated reports and data processing, saving 10+ hours of manual work per week.',
  'Collaborated with stakeholders to refine workflows and deliver modules within sprint timelines.',
]
// Project "Key: value" lines; the first group is what "Add all common keys" inserts.
export const STACK_KEYS = ['Frontend', 'Backend', 'Database', 'Architecture', 'Cloud', 'Client', 'Team Size', 'Role', 'Domain',
  'ORM', 'APIs', 'Auth', 'Cache', 'Data Processing', 'DevOps', 'Unit Testing', 'API Testing', 'Version Control', 'Ticketing Tool', 'Platform']
export const COMMON_STACK_KEYS = STACK_KEYS.slice(0, 9)
export const DEGREES = ['10th', '12th', 'Diploma', 'B.E.', 'B.Tech', 'B.Sc. (CS)', 'B.Sc. (IT)', 'B.Sc.', 'BCA', 'BCS', 'B.Com', 'BBA', 'BA',
  'M.E.', 'M.Tech', 'M.Sc. (CS)', 'M.Sc. (IT)', 'M.Sc.', 'MCA', 'MCS', 'M.Com', 'MBA', 'PGDAC (CDAC)']
export const SCHOOL = ['10th', '12th']
export const BOARD = 'Maharashtra State Board'
export const INSTITUTES = [BOARD, 'CBSE', 'ICSE', 'MSBTE', 'SPPU University', 'Pune University', 'Mumbai University', 'Shivaji University',
  'Dr. Babasaheb Ambedkar Marathwada University', 'RTM Nagpur University', 'North Maharashtra University', 'Solapur University',
  'SRTM University', 'Amravati University', 'BITS Pilani', 'IGNOU', 'CDAC', 'Savitribai Phule Pune University']
export const SCORE_UNITS = ['%', 'CGPA']
export const ACHIEVEMENTS = [
  '{dev}Improved API response times by 35% through {db} query tuning and caching.',
  '{dev}Led migration of a legacy module to {fw}, improving performance by 50%.',
  'Reduced manual effort by 40% by automating recurring tasks.',
  'Delivered 10+ client features on schedule, earning client appreciation.',
  'Received the "Star Performer of the Year" award for consistent delivery.',
  'Mentored 3+ junior team members and conducted internal training sessions.',
  'Earned the {cert} certification.',
]
export const HOBBIES = ['Reading', 'Coding', 'Exploring Technology', 'Traveling', 'Singing', 'Music', 'Cricket', 'Chess', 'Photography', 'Cooking', 'Drawing', 'Gaming', 'Yoga', 'Trekking', 'Writing', 'Dancing']
export const STRENGTHS = ['Self-motivated', 'Good Communication Skills', 'Problem-Solving', 'Adaptability', 'Team Leadership', 'Team Player',
  'Quick Learner', 'Time Management', 'Hardworking', 'Positive Attitude', 'Analytical Thinking', 'Attention to Detail']
export const LANGUAGES = ['English', 'Hindi', 'Marathi', 'Gujarati', 'Kannada', 'Telugu', 'Tamil', 'Bengali', 'Punjabi', 'Urdu', 'Malayalam']
export const MARITAL = ['Bachelor', 'Married'] // '' = leave out of the resume
export const CITIES = ['Pune, Maharashtra', 'Mumbai, Maharashtra', 'Thane, Maharashtra', 'Navi Mumbai, Maharashtra', 'Nashik, Maharashtra',
  'Nagpur, Maharashtra', 'Chhatrapati Sambhajinagar, Maharashtra', 'Kolhapur, Maharashtra', 'Solapur, Maharashtra', 'Satara, Maharashtra',
  'Sangli, Maharashtra', 'Ahilyanagar, Maharashtra', 'Jalgaon, Maharashtra', 'Latur, Maharashtra', 'Nanded, Maharashtra', 'Amravati, Maharashtra',
  'Akola, Maharashtra', 'Dhule, Maharashtra', 'Ratnagiri, Maharashtra', 'Beed, Maharashtra', 'Bengaluru, Karnataka', 'Hyderabad, Telangana',
  'Chennai, Tamil Nadu', 'Delhi', 'Noida, Uttar Pradesh', 'Gurugram, Haryana', 'Ahmedabad, Gujarat', 'Indore, Madhya Pradesh']

/* ---------- standard projects (Adysun Ventures) ---------- */
// Every new resume gets these, written for the resume's technology stack; switching the stack rewrites the ones not edited by hand.
// A project = its own facts (client, team, domain…) + a per-technology "Key: value" stack and three one-line contributions.
export const PROJECT_COMPANY = 'Adysun Ventures Pvt. Ltd.'
export const READY_PROJECTS = [
  { name: 'ALLEGRO', client: 'EU', team: 5, domain: 'E-Commerce & Marketplace', arch: 'Microservices', area: 'e-commerce', only: ['Data Engineering'],
    features: 'catalogue, order, and payment workflows', data: 'high-volume e-commerce data',
    de: { stack: 'Backend: Python, SQL, FastAPI\nData Engineering: ETL/ELT, Data Pipelines, Data Transformation\nData Processing: Pandas, PySpark, Apache Spark\nData Orchestration: Apache Airflow\nDatabase: PostgreSQL, MongoDB\nData Warehouse: Snowflake\nCloud: AWS (S3, Glue, Lambda)\nArchitecture: Microservices\nCache: Redis\nDevOps: Docker, Jenkins, GitHub Actions\nUnit Testing: Pytest\nVersion Control: GitHub', bullets: [
      'Developed scalable ETL/ELT pipelines for processing high-volume e-commerce data.',
      'Built data ingestion, transformation, and validation workflows using Python, SQL, Pandas.',
      'Integrated PostgreSQL, MongoDB, and Snowflake for centralized analytics and business reporting.'] } },
  { name: 'SCAUT', client: 'EU', team: 5, domain: 'Background Verification (BGV)', arch: 'Microservices', area: 'BGV',
    features: 'candidate verification workflows and document checks', data: 'candidate, document and verification records',
    python: { backend: 'Python, FastAPI', db: 'PostgreSQL, MongoDB', data: 'Pandas', bullets: [
      'Developed scalable BGV backend services using Python and FastAPI.',
      'Built REST APIs for candidate verification workflows and data processing.',
      'Integrated PostgreSQL and MongoDB with Pandas for data validation and transformation.'] },
    de: { stack: 'Backend: Python, SQL, FastAPI\nData Engineering: ETL/ELT, Data Pipelines, Data Transformation\nData Processing: Pandas, PySpark, Apache Spark\nData Orchestration: Apache Airflow\nDatabase: PostgreSQL, MongoDB\nData Warehouse: Snowflake\nCloud: AWS (S3, Glue, Lambda)\nArchitecture: Microservices\nCache: Redis\nDevOps: Docker, GitHub Actions\nUnit Testing: Pytest\nVersion Control: GitHub', bullets: [
      'Developed scalable data engineering pipelines using Python, Pandas, PySpark, and Apache Spark.',
      'Designed and automated ETL/ELT workflows using Apache Airflow for data processing.',
      'Utilized AWS S3, AWS Glue, and Lambda for scalable cloud-based data processing and storage.'] } },
  { name: 'Newport Sports Management Inc', client: 'USA', team: 8, domain: 'Sports Management', arch: 'Monolithic', area: 'sports management',
    features: 'tournament management, team registration, and scheduling', data: 'tournament, team, player, and match datasets',
    python: { backend: 'Python, Django', db: 'PostgreSQL', data: 'Pandas, NumPy', bullets: [
      'Developed backend services using Python and Django for sports management.',
      'Built features for tournament management, team registration, and scheduling.',
      'Implemented match management and performance tracking workflows.'] },
    de: { stack: 'Backend: Python, Django, FastAPI\nData Engineering: ETL/ELT, Data Pipelines, Data Transformation\nData Processing: Pandas, NumPy\nDatabase: PostgreSQL, MongoDB\nData Orchestration: Apache Airflow\nData Warehouse: Snowflake\nCloud: AWS (S3, Lambda, Glue)\nCache: Redis\nAuth: JWT\nDevOps: Docker, GitHub Actions\nUnit Testing: Pytest\nVersion Control: GitHub', bullets: [
      'Developed scalable ETL pipelines using Python, Pandas, SQL, and Apache Airflow.',
      'Built data processing workflows for tournament, team, player, and match datasets.',
      'Implemented data validation, transformation, and integration across PostgreSQL, MongoDB, and Snowflake.'] } },
  { name: 'HealthOne', client: 'CA', team: 5, domain: 'Health & Medicare', arch: 'Monolithic', area: 'healthcare',
    features: 'health, appointment, and assessment workflows', data: 'health, appointment, and assessment datasets',
    python: { backend: 'Python, Django', db: 'MySQL', bullets: [
      'Developed healthcare backend services using Python and Django.',
      'Implemented health, appointment, and assessment workflows.',
      'Built Django models, APIs, authentication, and MySQL operations.'] },
    de: { stack: 'Backend: Python, FastAPI\nData Engineering: ETL/ELT, Data Pipelines, Data Transformation\nData Processing: Pandas, NumPy\nDatabase: MySQL, PostgreSQL\nData Orchestration: Apache Airflow\nData Warehouse: Snowflake\nCloud: AWS (S3, Glue, Lambda)\nArchitecture: Microservices\nCache: Redis\nAuth: JWT\nDevOps: Docker, GitHub Actions\nUnit Testing: Pytest\nVersion Control: GitHub', bullets: [
      'Developed ETL pipelines using Python, SQL, Pandas, and Apache Airflow for healthcare data processing.',
      'Built data ingestion and transformation workflows for health, appointment, and assessment datasets.',
      'Implemented data validation and integration across MySQL, PostgreSQL, and Snowflake.'] } },
  { name: 'RELIABILITY - Absa Group', client: 'CA', team: 5, domain: 'Banking & Finance', arch: 'Monolithic', area: 'banking data migration',
    platform: 'Ubuntu, Docker', cloud: 'OnPrem', features: 'data transformation, validation, reconciliation, and MIS reporting', data: 'banking transaction datasets',
    python: { backend: 'Python, FastAPI', db: 'Oracle', data: 'Pandas', bullets: [
      'Developed ETL pipelines and FastAPI services for banking data migration.',
      'Implemented data transformation, validation, reconciliation, and MIS reporting.',
      'Optimized data processing with Python, Pandas, SQL, and Oracle.'] },
    de: { stack: 'Platform: Ubuntu, Docker\nBackend: Python, Django, FastAPI\nData Engineering: ETL/ELT, Data Pipelines, Data Transformation\nData Processing: Pandas, PySpark, NumPy\nDatabase: Oracle, PostgreSQL\nData Warehouse: Snowflake\nData Orchestration: Apache Airflow\nArchitecture: Monolithic\nCache: Redis\nAuth: JWT\nCloud: On-Premises, AWS\nVersion Control: GitHub', bullets: [
      'Developed ETL pipelines using Python, SQL, Pandas, and Apache Airflow for banking data processing.',
      'Implemented data transformation, validation, reconciliation, and MIS reporting workflows.',
      'Optimized large-scale data processing using PySpark, Oracle, PostgreSQL, and Snowflake.'] } },
]
// Backend technologies: language + framework (fast = API-first projects), databases, and the rest of the stack line.
// Database: '' = the project's own (MySQL/PostgreSQL/Oracle…) where the technology supports it.
export const PROJECT_TECH = {
  Python: { lang: 'Python', fw: 'Django', fast: 'FastAPI', front: 'React.js, Tailwind CSS', db: '', data: 'Pandas, NumPy', auth: 'JWT', cloud: 'AWS', devops: 'Docker, GitHub Actions', test: 'Pytest' },
  '.NET': { lang: 'C#', fw: 'ASP.NET Core', fast: 'ASP.NET Core Web API', extra: 'Entity Framework Core', front: 'Angular, Bootstrap', db: 'MS SQL Server', auth: 'JWT, Azure AD', cloud: 'Microsoft Azure', devops: 'Azure DevOps', test: 'xUnit, NUnit' },
  PHP: { lang: 'PHP 8', fw: 'Laravel', fast: 'Laravel', extra: 'Eloquent ORM', front: 'Blade, Bootstrap 5, jQuery', db: 'MySQL', auth: 'Laravel Sanctum, JWT', cloud: 'AWS', devops: 'GitHub Actions', test: 'PHPUnit' },
}
// Non-backend technologies: stack keys + three contributions ({area} / {features} = the project's).
export const PROJECT_ROLE_TEXT = {
  DevOps: { stack: 'Platform: Ubuntu\nCloud: AWS (EC2, EKS, S3)\nContainers: Docker, Kubernetes\nCI/CD: Jenkins, GitHub Actions\nIaC: Terraform\nMonitoring: Prometheus, Grafana\nVersion Control: GitHub', bullets: [
    'Set up CI/CD pipelines for the {area} platform using Jenkins and GitHub Actions.', 'Containerized services with Docker and deployed them on Kubernetes (AWS EKS).', 'Provisioned infrastructure with Terraform and monitored it with Prometheus and Grafana.'] },
  'Business Analyst': { stack: 'Tools: Jira, Confluence, MS Visio, Figma\nDocumentation: BRD, FRD, User Stories\nData: SQL, Advanced Excel, Power BI\nMethodology: Agile, Scrum', bullets: [
    'Gathered and documented requirements for {features}.', 'Wrote BRD, FRD, and user stories in Jira and Confluence.', 'Supported UAT and sprint planning with the development team.'] },
  'Manual & Automation Testing': { stack: 'Manual Testing: Functional, Regression, UAT\nAutomation: Selenium WebDriver, TestNG, Cucumber\nAPI Testing: Postman, Rest Assured\nTools: Jira, TestRail, Jenkins\nVersion Control: GitHub', bullets: [
    'Tested the {area} platform across functional, regression and UAT cycles.', 'Automated regression suites with Selenium WebDriver and TestNG.', 'Logged and tracked defects in Jira through to closure.'] },
  'App Support': { stack: 'Ticketing Tool: ServiceNow, Jira Service Desk\nOperating Systems: Windows, Linux\nNetworking: TCP/IP, DNS, VPN\nTools: Active Directory, Microsoft 365', bullets: [
    'Provided L1/L2 support to users of the {area} platform.', 'Resolved incidents and service requests within SLA in ServiceNow.', 'Maintained the knowledge base and escalated defects to the development team.'] },
}
