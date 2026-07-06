// Curated practice interview question bank used on /dashboard/questions
export const questionCategories = [
    'Behavioral',
    'JavaScript',
    'React',
    'Backend',
    'System Design',
]

export const practiceQuestions = [
    // ---------- Behavioral ----------
    {
        category: 'Behavioral',
        question: 'Tell me about yourself.',
        answer: 'Give a concise 60-90 second pitch: your current role, a few relevant achievements, the skills that fit this job, and why you are excited about this opportunity. Keep it professional and tailored to the role rather than personal history.',
    },
    {
        category: 'Behavioral',
        question: 'Describe a challenging project you worked on and how you handled it.',
        answer: 'Use the STAR method — Situation, Task, Action, Result. Set the context, explain your specific responsibility, walk through the actions you took, and finish with a measurable outcome and what you learned.',
    },
    {
        category: 'Behavioral',
        question: 'Tell me about a time you disagreed with a teammate.',
        answer: 'Show emotional maturity: describe the disagreement objectively, how you listened to their perspective, how you communicated your own with data, and how you reached a resolution that served the project — not who "won".',
    },
    {
        category: 'Behavioral',
        question: 'Where do you see yourself in five years?',
        answer: 'Show ambition aligned with the role: mention growing your technical depth or leadership, taking on more ownership, and contributing to the kind of problems this company solves. Avoid rigid titles.',
    },

    // ---------- JavaScript ----------
    {
        category: 'JavaScript',
        question: 'What is the difference between let, const, and var?',
        answer: 'var is function-scoped and hoisted with an undefined initialization; let and const are block-scoped and live in the temporal dead zone until declared. const cannot be reassigned (though objects it holds can still be mutated). Prefer const by default, let when reassignment is needed, and avoid var.',
    },
    {
        category: 'JavaScript',
        question: 'Explain closures with an example.',
        answer: 'A closure is a function that remembers the variables from the scope in which it was created, even after that scope has returned. Example: a counter factory that returns an inner function incrementing a private count variable — each returned function keeps its own reference to count.',
    },
    {
        category: 'JavaScript',
        question: 'What is the difference between == and ===?',
        answer: '== performs type coercion before comparing, so "1" == 1 is true. === (strict equality) compares value and type without coercion, so "1" === 1 is false. Prefer === to avoid subtle bugs.',
    },
    {
        category: 'JavaScript',
        question: 'What is the event loop?',
        answer: 'JavaScript is single-threaded. The event loop continuously checks the call stack and, when it is empty, moves queued callbacks (from the task and microtask queues) onto the stack. Microtasks (promises) run before the next macrotask (setTimeout, I/O), enabling non-blocking async behavior.',
    },

    // ---------- React ----------
    {
        category: 'React',
        question: 'What is the virtual DOM and how does it work?',
        answer: 'The virtual DOM is an in-memory representation of the UI. On state change, React builds a new virtual tree, diffs it against the previous one (reconciliation), and applies only the minimal set of changes to the real DOM — making updates efficient.',
    },
    {
        category: 'React',
        question: 'Explain the difference between useEffect and useLayoutEffect.',
        answer: 'Both run side effects, but useEffect runs asynchronously after the browser paints, while useLayoutEffect runs synchronously after DOM mutations but before paint. Use useLayoutEffect only when you must read layout and re-render before the user sees a flicker.',
    },
    {
        category: 'React',
        question: 'What are keys in React and why are they important?',
        answer: 'Keys give list items a stable identity so React can match elements between renders during reconciliation. Using a stable unique id (not the array index) prevents incorrect state reuse and unnecessary re-renders when the list changes.',
    },
    {
        category: 'React',
        question: 'How do you optimize performance in a React app?',
        answer: 'Memoize expensive computations with useMemo, stabilize callbacks with useCallback, prevent needless re-renders with React.memo, code-split with lazy/Suspense, virtualize long lists, and keep state as local as possible to limit the render scope.',
    },

    // ---------- Backend ----------
    {
        category: 'Backend',
        question: 'What is the difference between SQL and NoSQL databases?',
        answer: 'SQL databases are relational with a fixed schema and strong consistency, ideal for structured, related data and complex queries. NoSQL databases (document, key-value, graph) offer flexible schemas and horizontal scaling, suited to large volumes of unstructured or rapidly-evolving data.',
    },
    {
        category: 'Backend',
        question: 'Explain REST and its core principles.',
        answer: 'REST is an architectural style using stateless HTTP requests around resources identified by URLs. Core principles: statelessness, a uniform interface, proper use of HTTP verbs (GET, POST, PUT, DELETE), meaningful status codes, and resource representations (usually JSON).',
    },
    {
        category: 'Backend',
        question: 'What is the difference between authentication and authorization?',
        answer: 'Authentication verifies who you are (login, tokens). Authorization determines what you are allowed to do (roles, permissions). Authentication always comes first; authorization gates access to specific resources afterward.',
    },
    {
        category: 'Backend',
        question: 'How would you handle database indexing for performance?',
        answer: 'Add indexes on columns frequently used in WHERE, JOIN, and ORDER BY clauses. Indexes speed up reads but slow writes and use storage, so index selectively. Use composite indexes for multi-column queries and analyze query plans to find missing or unused indexes.',
    },

    // ---------- System Design ----------
    {
        category: 'System Design',
        question: 'How would you design a URL shortener like Bitly?',
        answer: 'Generate a short unique key (base62 of an incrementing id or a hash), store the key→URL mapping in a fast datastore, and redirect on lookup. Add caching for hot links, a CDN, rate limiting, and analytics. Discuss key collisions, scale, and read-heavy optimization.',
    },
    {
        category: 'System Design',
        question: 'What is caching and where would you apply it?',
        answer: 'Caching stores frequently accessed data in a fast layer (in-memory, CDN, browser) to reduce latency and load. Apply it to expensive queries, static assets, and hot API responses. Address invalidation, TTLs, and consistency trade-offs.',
    },
    {
        category: 'System Design',
        question: 'How do you scale a web application to handle millions of users?',
        answer: 'Scale horizontally behind a load balancer, make services stateless, add caching layers, use read replicas and database sharding, offload heavy work to async queues, use a CDN for static content, and monitor with metrics and autoscaling.',
    },
    {
        category: 'System Design',
        question: 'Explain the CAP theorem.',
        answer: 'In a distributed system you can guarantee only two of Consistency, Availability, and Partition tolerance simultaneously. Since network partitions are unavoidable, real systems choose between consistency (CP) and availability (AP) during a partition based on their requirements.',
    },
]
