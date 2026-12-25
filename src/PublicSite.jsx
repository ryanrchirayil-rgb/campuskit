import { useEffect } from "react";
import "./PublicSite.css";

const SITE_URL = "https://campuskit-opal.vercel.app";

const pageMeta = {
  "/": {
    title: "CampusKit | A Clearer Way to Organise College Life",
    description: "Plan your college timetable, track attendance by subject and calculate your CGPA with CampusKit's free student tools and practical study guides.",
  },
  "/about": {
    title: "About CampusKit | Student Organisation Tools",
    description: "Learn why CampusKit was created and how its timetable, attendance and CGPA tools help students organise academic information.",
  },
  "/contact": {
    title: "Contact CampusKit | Support and Feedback",
    description: "Find out how to contact the CampusKit team with questions, feedback, corrections or privacy requests.",
  },
  "/privacy": {
    title: "Privacy Policy | CampusKit",
    description: "Read how CampusKit handles account details, academic information, local storage and cloud synchronisation.",
  },
  "/terms": {
    title: "Terms of Use | CampusKit",
    description: "Review the terms that apply when using CampusKit's student organisation tools.",
  },
  "/guides": {
    title: "Student Guides | CampusKit",
    description: "Practical guides to attendance planning, timetable organisation and understanding semester grades and CGPA.",
  },
  "/guides/attendance": {
    title: "How to Track College Attendance | CampusKit Guide",
    description: "Learn how to calculate attendance, understand attendance targets and plan the remaining classes in a semester.",
  },
  "/guides/timetable": {
    title: "How to Build a Useful College Timetable | CampusKit Guide",
    description: "A practical guide to organising weekly classes, handling timetable changes and building a reliable academic routine.",
  },
  "/guides/cgpa": {
    title: "How SGPA and CGPA Work | CampusKit Guide",
    description: "Understand semester grade point averages, cumulative grade point averages, credits and weighted CGPA calculations.",
  },
};

function SiteHeader() {
  return (
    <header className="site-header">
      <a className="site-brand" href="/" aria-label="CampusKit home">
        <span className="site-brand-mark">C</span>
        <span>CampusKit</span>
      </a>
      <nav className="site-nav" aria-label="Main navigation">
        <a href="/guides">Student guides</a>
        <a href="/about">About</a>
        <a className="site-nav-cta" href="/app">Open CampusKit <span aria-hidden="true">→</span></a>
      </nav>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div>
          <a className="site-brand footer-brand" href="/">
            <span className="site-brand-mark">C</span>
            <span>CampusKit</span>
          </a>
          <p>Simple tools and practical guidance for keeping college life organised.</p>
        </div>
        <div className="footer-links">
          <div><strong>Explore</strong><a href="/guides">Student guides</a><a href="/about">About CampusKit</a><a href="/contact">Contact</a></div>
          <div><strong>Information</strong><a href="/privacy">Privacy policy</a><a href="/terms">Terms of use</a><a href="/app">Student dashboard</a></div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} CampusKit. All rights reserved.</span>
        <span>Designed to make academic organisation clearer.</span>
      </div>
    </footer>
  );
}

function PageShell({ eyebrow, title, intro, children }) {
  return (
    <main className="public-main">
      <section className="page-hero">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{intro}</p>
      </section>
      <article className="prose">{children}</article>
    </main>
  );
}

function HomePage() {
  return (
    <main>
      <section className="home-hero">
        <div className="home-hero-copy">
          <p className="eyebrow">YOUR COLLEGE, MORE ORGANISED</p>
          <h1>Spend less time organising. Focus more on learning.</h1>
          <p className="hero-description">CampusKit brings your weekly timetable, subject-wise attendance and semester grade calculations into one straightforward student workspace.</p>
          <div className="hero-actions">
            <a className="button-primary" href="/app">Open your student dashboard <span aria-hidden="true">→</span></a>
            <a className="button-secondary" href="/guides">Explore student guides</a>
          </div>
          <p className="hero-note">A practical organiser for students. Your academic records remain yours to manage.</p>
        </div>
        <div className="hero-preview" aria-label="Illustration of the CampusKit student dashboard">
          <div className="preview-top"><span className="preview-dot"></span><span className="preview-dot"></span><span className="preview-dot"></span><span className="preview-title">Your student space</span></div>
          <div className="preview-welcome"><span>YOUR OVERVIEW</span><strong>Good day, Student!</strong><small>A clearer view of your semester.</small></div>
          <div className="preview-stats"><div><span>Attendance</span><b>Subject-wise</b><i>Track progress</i></div><div><span>CGPA</span><b>Semester grades</b><i>Credit weighted</i></div></div>
          <div className="preview-schedule"><strong>Weekly organisation</strong><div><span>MON</span><i></i><small>Classes and study time</small></div><div><span>WED</span><i></i><small>Review attendance</small></div><div><span>FRI</span><i></i><small>Update semester records</small></div></div>
        </div>
      </section>

      <section className="section-block">
        <div className="section-heading"><p className="eyebrow">THE ESSENTIALS</p><h2>Three tools for your academic routine</h2><p>Keep everyday academic information in one place instead of spreading it across notes and spreadsheets.</p></div>
        <div className="feature-grid">
          <article className="feature-card"><span className="feature-icon">▦</span><h3>Attendance tracker</h3><p>Record attended and missed classes, review each subject separately and compare progress with the attendance target you set.</p><a href="/guides/attendance">Read the attendance guide →</a></article>
          <article className="feature-card"><span className="feature-icon">▤</span><h3>Timetable organiser</h3><p>Keep your weekly class schedule together and account for one-off changes such as extra or cancelled sessions.</p><a href="/guides/timetable">Read the timetable guide →</a></article>
          <article className="feature-card"><span className="feature-icon">▥</span><h3>CGPA calculator</h3><p>Save semester grade-point averages and credits to calculate a credit-weighted cumulative result.</p><a href="/guides/cgpa">Understand CGPA calculations →</a></article>
        </div>
      </section>

      <section className="how-section">
        <div className="section-heading"><p className="eyebrow">A SIMPLE WORKFLOW</p><h2>Make your academic records easier to maintain</h2><p>Small, regular updates make your records more useful throughout the semester.</p></div>
        <div className="steps-grid"><div><b>01</b><h3>Set up your schedule</h3><p>Add the classes that make up your regular week. Update it when your institution announces a change.</p></div><div><b>02</b><h3>Record attendance</h3><p>Mark each completed session consistently. Check subject-level progress rather than relying on memory.</p></div><div><b>03</b><h3>Review your semester</h3><p>Use your saved grades and credits to understand your academic progress over time.</p></div></div>
      </section>

      <section className="guides-callout"><div><p className="eyebrow">LEARN THE BASICS</p><h2>Useful explanations, not just calculators.</h2><p>Explore practical student guides covering attendance planning, timetable habits and grade-point calculations.</p></div><a className="button-primary" href="/guides">Browse all guides →</a></section>
      <section className="faq-section"><div className="section-heading"><p className="eyebrow">COMMON QUESTIONS</p><h2>CampusKit, explained</h2></div><div className="faq-list">
        <details><summary>What can I do with CampusKit?</summary><p>CampusKit provides a student dashboard with a timetable organiser, subject-wise attendance tracker, CGPA calculator and academic alerts.</p></details>
        <details><summary>Does CampusKit calculate attendance automatically?</summary><p>CampusKit uses the timetable and attendance records you enter to summarise your recorded attendance and planned sessions. It cannot verify whether you physically attended a class, so keep your entries accurate.</p></details>
        <details><summary>How is CGPA calculated?</summary><p>The overall result is calculated as the sum of each semester's SGPA multiplied by its total credits, divided by the total credits across the included semesters. Check your institution's official grading rules for the method it requires.</p></details>
        <details><summary>Is CampusKit a replacement for my college portal?</summary><p>No. It is an independent organisation tool. Your institution's official portal, academic regulations and published results remain the authoritative sources.</p></details>
      </div></section>
    </main>
  );
}

function AboutPage() {
  return <PageShell eyebrow="ABOUT CAMPUSKIT" title="A simpler way to keep track of college life." intro="CampusKit is a student-focused organisation tool built around three everyday needs: knowing your schedule, keeping attendance records and understanding semester grades.">
    <h2>Why CampusKit exists</h2><p>College students often keep their class schedules, attendance records and semester results in different places. A timetable may live in a notebook, attendance may be estimated from memory, and grade calculations may be repeated in a spreadsheet. CampusKit brings these tasks into one workspace so students can review their own records more easily.</p>
    <h2>What the platform helps with</h2><ul><li><strong>Timetable organisation:</strong> keep a weekly schedule and record relevant one-off class changes.</li><li><strong>Attendance tracking:</strong> mark class sessions and review attendance by subject against a chosen target.</li><li><strong>Grade calculations:</strong> record semester SGPA and credits to calculate a weighted CGPA.</li><li><strong>Academic overview:</strong> view a dashboard with a summary of saved records and relevant reminders.</li></ul>
    <h2>What CampusKit does not do</h2><p>CampusKit is not an official college system, examination authority or source of academic results. It does not verify attendance or guarantee that a calculated result matches every institution's rules. Students should confirm important academic information with their college and use the grading method specified by their institution.</p>
    <h2>Our approach</h2><p>The aim is to keep the interface understandable and the calculations transparent. Students enter and maintain their own information, and should review it regularly for accuracy.</p>
    <p><a href="/guides">Explore the student guides</a> or <a href="/app">open the CampusKit dashboard</a>.</p>
  </PageShell>;
}

function GuidesPage() {
  return <PageShell eyebrow="STUDENT RESOURCE CENTRE" title="Practical guides for a more organised semester." intro="Understand the academic information you track, learn how common calculations work and build simple routines that make your records more reliable.">
    <div className="guide-list">
      <a className="guide-list-card" href="/guides/attendance"><span>01 · ATTENDANCE</span><h2>How to track college attendance and plan ahead</h2><p>Learn the difference between attendance percentage, planned classes, remaining sessions and a target percentage.</p><b>Read guide →</b></a>
      <a className="guide-list-card" href="/guides/timetable"><span>02 · TIMETABLES</span><h2>How to build and maintain a useful college timetable</h2><p>Organise recurring classes, record schedule changes and make your weekly plan easier to trust.</p><b>Read guide →</b></a>
      <a className="guide-list-card" href="/guides/cgpa"><span>03 · GRADES</span><h2>Understanding SGPA, CGPA and credit-weighted averages</h2><p>See how credits affect a cumulative grade-point average, with a worked example.</p><b>Read guide →</b></a>
    </div>
  </PageShell>;
}

function AttendanceGuide() {
  return <PageShell eyebrow="STUDENT GUIDE · ATTENDANCE" title="How to track college attendance and plan ahead" intro="Attendance becomes easier to manage when you record each class consistently and understand what the percentage actually represents.">
    <h2>1. Understand the attendance percentage</h2><p>A common way to express attendance is the number of classes attended divided by the number of classes held or counted, multiplied by 100.</p><div className="formula">Attendance (%) = (Classes attended ÷ Classes counted) × 100</div><p>For example, if a student attended 36 out of 40 counted classes, the attendance percentage is 90%. This example is illustrative; institutions may define counted sessions differently.</p>
    <h2>2. Keep records by subject</h2><p>An overall percentage can hide differences between subjects. A student may have strong attendance in most classes but be below the required threshold in one subject. Record each subject separately and use the rules published by your institution.</p>
    <h2>3. Understand the effect of future classes</h2><p>Your current percentage is based on sessions already counted. Future classes can change the final percentage. If you want to estimate the minimum number of future classes to attend to reach a target, use:</p><div className="formula">Classes still needed = ceil((Target percentage × Total planned classes) ÷ 100) − Classes already attended</div><p>For a target of 75%, 40 total planned classes and 26 already attended, the minimum total attended count is 30. That means at least 4 of the remaining planned classes must be attended, assuming the total planned count does not change and all sessions are counted equally. Always check your institution's attendance rules.</p>
    <h2>4. Record changes promptly</h2><p>Cancelled classes, extra sessions, holidays and timetable changes can affect the number of sessions counted. Update your records when an official change is announced. Avoid treating an unmarked past class as attended or absent until you have checked it.</p>
    <h2>5. Use reminders as prompts, not official decisions</h2><p>A tracker can highlight a subject that needs attention, but it cannot know whether a class was held, whether an exemption applies or whether your college uses special attendance rules. Confirm borderline cases with the relevant faculty or academic office.</p>
    <h2>Common attendance-tracking mistakes</h2><ul><li>Updating several weeks of classes from memory instead of recording them regularly.</li><li>Mixing up cancelled sessions and classes that were held.</li><li>Looking only at an overall percentage and overlooking an individual subject.</li><li>Assuming every institution calculates attendance in exactly the same way.</li></ul>
    <p>CampusKit's <a href="/app">attendance tracker</a> lets you record sessions and review subject-level summaries. You remain responsible for entering accurate records.</p>
  </PageShell>;
}

function TimetableGuide() {
  return <PageShell eyebrow="STUDENT GUIDE · TIMETABLES" title="How to build and maintain a useful college timetable" intro="A timetable is most useful when it reflects the classes that are actually scheduled, not just the plan you made at the start of term.">
    <h2>1. Start with the official schedule</h2><p>Use the latest timetable published by your department or institution. Add each recurring class with its correct day, start time, end time and subject. If rooms or locations matter to you, keep those details in a separate note if your planner does not support them.</p>
    <h2>2. Check for overlaps</h2><p>Review the week after entering classes. Two sessions should not occupy the same time unless your institution has explicitly provided alternative groups or rotations. Check practical sessions and labs carefully because their schedules may differ from lectures.</p>
    <h2>3. Separate regular classes from one-off changes</h2><p>A recurring weekly schedule is a baseline. Extra classes, rescheduled sessions and cancellations are exceptions that apply to particular dates. Keeping those changes distinct makes it easier to understand what is happening on a specific day.</p>
    <h2>4. Review the week before it begins</h2><p>Take a few minutes to check announcements for holidays, tests, room changes and replacement classes. Update your personal schedule only after checking the official notice.</p>
    <h2>5. Leave realistic time between commitments</h2><p>When planning study sessions around classes, account for travel between buildings, meals, breaks and time needed to prepare. A schedule with no transition time can be difficult to follow even if every individual entry is correct.</p>
    <h2>Weekly timetable checklist</h2><ul><li>Confirm that the schedule is the latest version.</li><li>Check class days and start/end times.</li><li>Review recurring overlaps and unusual rotations.</li><li>Add or remove one-off sessions when official updates arrive.</li><li>Recheck the next day's schedule before going to bed.</li></ul>
    <p>Use the <a href="/app">CampusKit timetable organiser</a> to keep your weekly schedule and dated changes together.</p>
  </PageShell>;
}

function CgpaGuide() {
  return <PageShell eyebrow="STUDENT GUIDE · GRADES" title="Understanding SGPA, CGPA and credit-weighted averages" intro="SGPA describes performance within a semester. CGPA combines semester results, and credits determine how much each semester contributes to a weighted average.">
    <h2>What is SGPA?</h2><p>Semester Grade Point Average (SGPA) is a grade-point measure for a particular semester. The exact formula and grade-point mapping depend on the institution. In many credit-based systems, course grade points are weighted by course credits.</p>
    <h2>What is CGPA?</h2><p>Cumulative Grade Point Average (CGPA) summarises performance across multiple semesters. When semester SGPA values and total credits are used, a credit-weighted calculation is:</p><div className="formula">CGPA = Σ(SGPA × semester credits) ÷ Σ(semester credits)</div>
    <h2>A worked example</h2><p>Suppose a student has two completed semesters:</p><table className="example-table"><thead><tr><th>Semester</th><th>SGPA</th><th>Total credits</th><th>SGPA × credits</th></tr></thead><tbody><tr><td>Semester 1</td><td>8.0</td><td>20</td><td>160</td></tr><tr><td>Semester 2</td><td>9.0</td><td>24</td><td>216</td></tr><tr><th>Total</th><th>—</th><th>44</th><th>376</th></tr></tbody></table><p>The weighted CGPA is 376 ÷ 44, which is approximately 8.55. A simple average of 8.0 and 9.0 would be 8.50, but that would not account for the different credit totals.</p>
    <h2>Why credits matter</h2><p>A semester with more credits contributes more to the weighted result. This is why you should enter the correct total credits for each semester rather than averaging all semester SGPAs equally.</p>
    <h2>Check your institution's rules</h2><p>Some institutions use different grade scales, exclusions, rounding rules or conversion formulas. The example above explains a common weighted method; it is not a substitute for your university's official regulations or transcript.</p>
    <p>CampusKit's <a href="/app">CGPA calculator</a> stores semester SGPA and total credits to calculate a weighted cumulative result.</p>
  </PageShell>;
}

function ContactPage() {
  const email = import.meta.env.VITE_CONTACT_EMAIL;
  return <PageShell eyebrow="CONTACT" title="Questions, feedback or corrections?" intro="CampusKit is intended to be straightforward to use. Clear feedback helps identify confusing explanations, calculation issues and accessibility problems.">
    <h2>What you can contact us about</h2><ul><li>Reporting a bug or a feature that is not behaving as described.</li><li>Suggesting improvements to the student guides or website content.</li><li>Reporting an accessibility or display issue.</li><li>Making a privacy-related request about your account information.</li></ul>
    <h2>Get in touch</h2>{email ? <p>Email: <a href={`mailto:${email}`}>{email}</a>. Please include a short description of the issue and the page or feature involved. Do not email passwords or sensitive academic documents.</p> : <p>The support email address has not yet been configured. Before publishing this website, set <code>VITE_CONTACT_EMAIL</code> in your deployment environment and redeploy so visitors have a working way to contact the site operator.</p>}
    <p>For account-specific questions, use the email address associated with your CampusKit account when writing to support.</p>
  </PageShell>;
}

function PrivacyPage() {
  return <PageShell eyebrow="LEGAL INFORMATION" title="Privacy Policy" intro="This policy explains what information CampusKit processes when you browse the public website or use the student dashboard. Last updated: 25 December 2026.">
    <p>CampusKit is a student organisation tool. This policy describes the information handled by the website and application. If the way the service operates changes, this policy should be updated before those changes are introduced.</p>
    <h2>Information you provide</h2><p>When you create an account, the authentication service processes your email address and password credentials. CampusKit does not need your college login credentials. Within the application, you may enter timetable entries, attendance records, semester grade-point averages, credit totals, and related academic planning information.</p>
    <h2>How information is stored</h2><p>CampusKit uses Supabase authentication and its database service for account access and cloud synchronisation. Academic information is associated with the signed-in account so it can be loaded across supported sessions. The application also uses browser local storage to maintain account-specific application data and support the interface. Do not use CampusKit as the only copy of important academic records.</p>
    <h2>How information is used</h2><ul><li>To create and authenticate your account.</li><li>To save and synchronise the academic information you choose to enter.</li><li>To calculate attendance summaries, grade averages and dashboard reminders.</li><li>To diagnose errors, maintain the service and respond to support requests.</li></ul>
    <h2>Service providers</h2><p>Supabase provides authentication and database infrastructure used by CampusKit. These providers process information as needed to deliver their services and are subject to their own terms and privacy documentation. CampusKit does not sell your personal information.</p>
    <h2>Cookies and advertising</h2><p>The public website and application may use essential browser storage required for authentication and application functionality. At the time of this policy's publication, CampusKit should not display advertising unless and until an advertising service has been configured and the site has been approved by that provider. If third-party advertising, analytics or other tracking services are added, this policy must be updated to identify the providers, explain their use of cookies or similar technologies, and describe available user controls before those services are enabled.</p>
    <h2>Data retention and account requests</h2><p>Information is retained while it is needed to provide the account and synchronisation features. To ask a question about your information or request account-data deletion, contact the site operator using the address on the <a href="/contact">Contact page</a>. A deletion request may require verification that you control the relevant account. Deleting local browser data alone does not delete cloud-stored information.</p>
    <h2>Security</h2><p>CampusKit relies on its hosting and database providers and reasonable application safeguards. No internet transmission or storage system can be guaranteed to be completely secure. Use a unique password and do not share your sign-in details.</p>
    <h2>Children and student information</h2><p>CampusKit is a general student organisation tool and is not designed to collect sensitive personal information. Do not enter medical information, government identification numbers, passwords for other services or information about other students.</p>
    <h2>Changes to this policy</h2><p>This policy may be revised when the service changes. The latest version will be published on this page with an updated revision date.</p>
    <h2>Contact</h2><p>For privacy questions or requests, use the contact details provided on the <a href="/contact">Contact page</a>.</p>
  </PageShell>;
}

function TermsPage() {
  return <PageShell eyebrow="LEGAL INFORMATION" title="Terms of Use" intro="These terms describe the basic conditions for using the CampusKit website and student organisation application. Last updated: 25 December 2026.">
    <h2>1. About the service</h2><p>CampusKit provides tools to organise timetable information, record attendance, calculate grade-point averages and review related summaries. It is an independent service and is not affiliated with or endorsed by any college or university unless expressly stated.</p>
    <h2>2. Your account</h2><p>You are responsible for providing an email address you control, keeping your password confidential and activity carried out through your account. Notify the site operator if you believe your account has been accessed without permission.</p>
    <h2>3. Accurate information</h2><p>You are responsible for the information you enter. CampusKit cannot independently verify whether classes took place, whether attendance was recorded correctly or whether grade and credit values match your official records.</p>
    <h2>4. Academic calculations</h2><p>Attendance and CGPA results are estimates based on the data and calculation method available in the application. Institutions may apply different rules, rounding methods, exclusions, credit definitions or grading scales. Always verify important decisions and results against official institutional records.</p>
    <h2>5. Acceptable use</h2><p>You agree not to misuse the service, attempt to access another person's account or data, interfere with the website's operation, or use the service for unlawful purposes.</p>
    <h2>6. Availability and changes</h2><p>CampusKit may be updated, temporarily unavailable or changed as the service develops. We will aim to keep the service useful, but do not guarantee uninterrupted availability or permanent storage. Keep your own copy of important academic information.</p>
    <h2>7. Intellectual property</h2><p>The CampusKit name, original website text, interface design and other original materials are owned by or licensed to the site operator. You may use the service for personal academic organisation. Do not copy or redistribute substantial parts of the website or application without permission.</p>
    <h2>8. Disclaimer and limitation</h2><p>The service is provided as an organisational aid and not as an official academic record, professional advice or a guarantee of academic outcomes. To the extent permitted by applicable law, the site operator is not responsible for decisions made solely on the basis of unverified entries or calculated summaries.</p>
    <h2>9. Privacy</h2><p>Your use of CampusKit is also subject to the <a href="/privacy">Privacy Policy</a>, which explains how account and application information is handled.</p>
    <h2>10. Contact and updates</h2><p>Questions about these terms can be sent using the details on the <a href="/contact">Contact page</a>. Updated terms will be published here with a revised date.</p>
  </PageShell>;
}

export default function PublicSite() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  useEffect(() => {
    const meta = pageMeta[path] || pageMeta["/"];
    document.title = meta.title;
    let description = document.querySelector('meta[name="description"]');
    if (!description) {
      description = document.createElement("meta");
      description.name = "description";
      document.head.appendChild(description);
    }
    description.content = meta.description;
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = `${SITE_URL}${path}`;
    const knownPath = Object.prototype.hasOwnProperty.call(pageMeta, path);
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
    }
    robots.content = knownPath ? "index, follow, max-image-preview:large" : "noindex, follow";
  }, [path]);

  let page;
  switch (path) {
    case "/": page = <HomePage />; break;
    case "/about": page = <AboutPage />; break;
    case "/contact": page = <ContactPage />; break;
    case "/privacy": page = <PrivacyPage />; break;
    case "/terms": page = <TermsPage />; break;
    case "/guides": page = <GuidesPage />; break;
    case "/guides/attendance": page = <AttendanceGuide />; break;
    case "/guides/timetable": page = <TimetableGuide />; break;
    case "/guides/cgpa": page = <CgpaGuide />; break;
    default: page = <PageShell eyebrow="PAGE NOT FOUND" title="We couldn't find that page." intro="The page may have moved or the address may be incorrect."><p>Return to the <a href="/">CampusKit homepage</a> or browse the <a href="/guides">student guides</a>.</p></PageShell>;
  }

  return <div className="public-site"><SiteHeader />{page}<SiteFooter /></div>;
}
