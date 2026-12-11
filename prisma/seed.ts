import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";

function daysFromNow(days: number, hour = 18): Date {
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date;
}

export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  // Clean existing seed data so re-running seed is idempotent and consistent
  await prisma.exam.deleteMany();
  await prisma.studyTask.deleteMany();
  await prisma.agentArtifact.deleteMany();
  await prisma.modulePerformance.deleteMany();
  await prisma.materialProgress.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.student.deleteMany();

  // ---------------------------------------------------------------------------
  // PERSONA 1: ROHAN SHARMA (Sem 5, At-risk, OS ATKT in 4 days)
  // ---------------------------------------------------------------------------
  await prisma.student.create({
    data: {
      id: "rohan-sharma",
      name: "Rohan Sharma",
      semester: 5,
      branch: "Computer Engineering",
      university: "Mumbai University",
      avatar: "RS",
      weeklyReadingHours: 5.5,
      weeklyReadingTarget: 14,
      studyStreak: 2,
      subjects: {
        create: [
          {
            name: "Operating Systems",
            code: "CSC502",
            materials: {
              create: [
                {
                  type: "BH_NOTES",
                  title: "OS Complete BH Notes (Modules 1–5)",
                  totalPages: 50,
                  readPages: 32,
                },
                {
                  type: "PYQ",
                  title: "MU OS Question Paper — May 2025",
                  totalPages: 10,
                  readPages: 0,
                },
                {
                  type: "PYQ",
                  title: "MU OS Question Paper — Dec 2024",
                  totalPages: 10,
                  readPages: 0,
                },
                {
                  type: "PYQ",
                  title: "MU OS Question Paper — May 2024",
                  totalPages: 10,
                  readPages: 0,
                },
                {
                  type: "VIVA",
                  title: "OS VIVA & Oral IMP Bank",
                  totalPages: 10,
                  readPages: 6,
                },
                {
                  type: "QBANK",
                  title: "OS Module-wise Question Bank",
                  totalPages: 16,
                  readPages: 8,
                },
                {
                  type: "LMR",
                  title: "OS Last Minute Revision (LMR) PDF",
                  totalPages: 13,
                  readPages: 4,
                },
              ],
            },
            modules: {
              create: [
                { module: "Deadlocks", quizScore: 30, labScore: 55 },
                { module: "Memory Management", quizScore: 45, labScore: 60 },
                { module: "Process Scheduling", quizScore: 62, labScore: 70 },
                { module: "File Systems & Disk Management", quizScore: 58, labScore: 68 },
              ],
            },
          },
          {
            name: "Computer Networks",
            code: "CSC503",
            materials: {
              create: [
                {
                  type: "BH_NOTES",
                  title: "CN Complete BH Notes",
                  totalPages: 52,
                  readPages: 38,
                },
                {
                  type: "PYQ",
                  title: "MU CN Question Paper — May 2025",
                  totalPages: 10,
                  readPages: 10,
                },
                {
                  type: "PYQ",
                  title: "MU CN Question Paper — Dec 2024",
                  totalPages: 10,
                  readPages: 0,
                },
                {
                  type: "VIVA",
                  title: "CN VIVA Questions",
                  totalPages: 12,
                  readPages: 8,
                },
                {
                  type: "QBANK",
                  title: "CN Practice QBank",
                  totalPages: 16,
                  readPages: 10,
                },
                {
                  type: "LMR",
                  title: "CN LMR Sheet",
                  totalPages: 10,
                  readPages: 5,
                },
              ],
            },
            modules: {
              create: [
                { module: "TCP Congestion Control", quizScore: 64, labScore: 72 },
                { module: "Routing & IPv4 Subnetting", quizScore: 58, labScore: 66 },
                { module: "Data Link & Framing", quizScore: 72, labScore: 78 },
              ],
            },
          },
          {
            name: "Database Management Systems",
            code: "CSC504",
            materials: {
              create: [
                {
                  type: "BH_NOTES",
                  title: "DBMS Complete BH Notes",
                  totalPages: 50,
                  readPages: 40,
                },
                {
                  type: "PYQ",
                  title: "MU DBMS Question Paper — May 2025",
                  totalPages: 10,
                  readPages: 10,
                },
                {
                  type: "PYQ",
                  title: "MU DBMS Question Paper — Dec 2024",
                  totalPages: 10,
                  readPages: 0,
                },
                {
                  type: "VIVA",
                  title: "SQL & DBMS VIVA Bank",
                  totalPages: 12,
                  readPages: 9,
                },
                {
                  type: "QBANK",
                  title: "DBMS QBank",
                  totalPages: 18,
                  readPages: 12,
                },
                {
                  type: "LMR",
                  title: "DBMS LMR",
                  totalPages: 10,
                  readPages: 6,
                },
              ],
            },
            modules: {
              create: [
                { module: "Normalization & Functional Dependencies", quizScore: 68, labScore: 74 },
                { module: "Transactions & Concurrency", quizScore: 62, labScore: 70 },
              ],
            },
          },
        ],
      },
      artifacts: {
        create: [
          {
            id: "art-rohan-pluto-os-banker",
            agent: "PLUTO",
            type: "NOTE",
            title: "Banker's Algorithm & Deadlock Avoidance Notes",
            subject: "Operating Systems",
            createdAt: daysFromNow(-3, 14),
            content:
              "### Banker's Algorithm (Deadlock Avoidance)\n\n" +
              "1. **Key Matrices:**\n" +
              "   - `Available[j]`: free instances of resource type Rj.\n" +
              "   - `Max[i][j]`: maximum demand of process Pi.\n" +
              "   - `Allocation[i][j]`: currently allocated instances.\n" +
              "   - `Need[i][j] = Max[i][j] - Allocation[i][j]`.\n\n" +
              "2. **Safety Algorithm:**\n" +
              "   - Initialize `Work = Available`, `Finish[i] = false`.\n" +
              "   - Find `i` with `Finish[i] == false` and `Need[i] <= Work`.\n" +
              "   - Update `Work += Allocation[i]`, `Finish[i] = true`.\n" +
              "   - System is in a **Safe State** if all `Finish[i] == true`.\n\n" +
              "3. **Exam Tip (MU 8–10 Marks):** Always write the Need matrix table explicitly before tracing the safe sequence.",
          },
          {
            id: "art-rohan-kabir-os-deadlocks",
            agent: "KABIR",
            type: "QBANK",
            title: "Deadlocks Practice QBank",
            subject: "Operating Systems",
            createdAt: daysFromNow(-2, 16),
            content:
              "### Kabir Deadlocks High-Yield QBank (Operating Systems)\n\n" +
              "- **Q1 (8 Marks):** State and explain Coffman's 4 necessary conditions for deadlock (Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait).\n" +
              "- **Q2 (10 Marks):** Given 5 processes P0–P4 and 3 resources A, B, C, compute the Need Matrix and verify if the system is safe using Banker's Algorithm.\n" +
              "- **Q3 (5 Marks):** Differentiate Deadlock Prevention vs Deadlock Avoidance vs Recovery.\n" +
              "- **Q4 (5 Marks):** Explain Resource Allocation Graph (RAG) with single vs multi-instance resources.\n" +
              "- **Q5 (MCQ):** Why does Dining Philosophers cause deadlock if all pick left fork simultaneously?",
          },
          {
            id: "art-rohan-lilic-os-memory",
            agent: "LILIC",
            type: "DOUBT",
            title: "Memory Management — Paging vs Segmentation Doubt",
            subject: "Operating Systems",
            createdAt: daysFromNow(-1, 20),
            content:
              "### Lilic Concept Breakdown: Paging vs Segmentation & Effective Access Time\n\n" +
              "- **Paging** divides physical memory into fixed-size *frames* and logical memory into equal-size *pages*, eliminating external fragmentation (only minor internal fragmentation in the last page).\n" +
              "- **Segmentation** divides memory into variable-size logical units (code, stack, heap), avoiding internal fragmentation but requiring compaction against external fragmentation.\n" +
              "- **TLB Effective Access Time (EAT):** `EAT = hit_ratio * (TLB_time + mem_time) + (1 - hit_ratio) * (TLB_time + 2 * mem_time)`.\n" +
              "- **Page Fault & Thrashing:** Watch Belady's anomaly in FIFO vs LRU replacement.",
          },
          {
            id: "art-rohan-kabir-cn-formula",
            agent: "KABIR",
            type: "FORMULA_LIST",
            title: "CN Subnetting & Delay Formula Sheet",
            subject: "Computer Networks",
            createdAt: daysFromNow(-5, 11),
            content:
              "### Computer Networks Quick Formulas\n" +
              "- Propagation Delay = `Distance / Propagation Speed`\n" +
              "- Transmission Delay = `Packet Size / Bandwidth`\n" +
              "- Usable Hosts per Subnet = `2^(32 - CIDR) - 2`",
          },
          {
            id: "art-rohan-kabir-os-viva",
            agent: "KABIR",
            type: "VIVA_IMP",
            title: "OS VIVA & Oral IMP Questions",
            subject: "Operating Systems",
            createdAt: daysFromNow(-4, 15),
            content:
              "### Kabir OS VIVA IMPs\n" +
              "- What is the difference between a process and a thread?\n" +
              "- Explain Coffman's 4 deadlock conditions with a real OS example.\n" +
              "- What is thrashing and how does the working-set model prevent it?",
          },
          {
            id: "art-rohan-uzi-os-atkt",
            agent: "UZI",
            type: "RULE_GUIDE",
            title: "MU OS ATKT Eligibility Summary (Demo Fixture)",
            subject: "Operating Systems",
            createdAt: daysFromNow(-4, 12),
            content:
              "### Demo University Rule Summary (Verify with MU Circular)\n" +
              "- Typical CBCS passing requires separate 40% in End-Sem (32/80) and Internal Assessment (8/20).\n" +
              "- Target 45–50+ marks rather than relying on conditional grace ordinances.",
          },
        ],
      },
      studyTasks: {
        create: [
          {
            title: "Revise Deadlock Prevention & Banker's Algorithm",
            description: "Overdue high-priority revision from Module 3 using Pluto Banker's note.",
            subject: "Operating Systems",
            dueDate: daysFromNow(-2, 19),
            status: "PENDING",
            priority: "HIGH",
          },
          {
            title: "Solve 10 Deadlocks MCQs from Kabir QBank",
            description: "Attempt Coffman conditions and Banker's safety sequence numericals.",
            subject: "Operating Systems",
            dueDate: daysFromNow(0, 20),
            status: "PENDING",
            priority: "HIGH",
          },
          {
            title: "Complete Remaining 18 Pages of OS BH Notes",
            description: "Cover Virtual Memory, Page Replacement (LRU/Optimal), and Disk Scheduling.",
            subject: "Operating Systems",
            dueDate: daysFromNow(1, 18),
            status: "PENDING",
            priority: "HIGH",
          },
          {
            title: "Attempt MU May 2025 OS PYQ Under Timed Conditions",
            description: "First of 3 untouched PYQ papers before the ATKT exam.",
            subject: "Operating Systems",
            dueDate: daysFromNow(2, 17),
            status: "PENDING",
            priority: "MEDIUM",
          },
          {
            title: "Read OS Process States BH Notes (Ch. 1–2)",
            description: "Completed foundation reading on PCB, context switching, and CPU schedulers.",
            subject: "Operating Systems",
            dueDate: daysFromNow(-4, 18),
            status: "COMPLETED",
            priority: "MEDIUM",
          },
        ],
      },
      exams: {
        create: [
          {
            subject: "Operating Systems",
            examType: "ATKT",
            examDate: daysFromNow(4, 10),
          },
          {
            subject: "Computer Networks",
            examType: "End-Semester",
            examDate: daysFromNow(14, 10),
          },
          {
            subject: "Database Management Systems",
            examType: "End-Semester",
            examDate: daysFromNow(19, 10),
          },
        ],
      },
    },
  });

  // ---------------------------------------------------------------------------
  // PERSONA 2: PRIYA PATEL (Sem 3, Exam-week student, DS 68%)
  // ---------------------------------------------------------------------------
  await prisma.student.create({
    data: {
      id: "priya-patel",
      name: "Priya Patel",
      semester: 3,
      branch: "Computer Engineering",
      university: "Gujarat University",
      avatar: "PP",
      weeklyReadingHours: 11.5,
      weeklyReadingTarget: 14,
      studyStreak: 6,
      subjects: {
        create: [
          {
            name: "Data Structures",
            code: "CE301",
            materials: {
              create: [
                {
                  type: "BH_NOTES",
                  title: "Data Structures BH Notes",
                  totalPages: 55,
                  readPages: 42,
                },
                {
                  type: "PYQ",
                  title: "GU DS Question Paper — Nov 2025",
                  totalPages: 10,
                  readPages: 10,
                },
                {
                  type: "PYQ",
                  title: "GU DS Question Paper — May 2025",
                  totalPages: 10,
                  readPages: 0,
                },
                {
                  type: "VIVA",
                  title: "DS Practical & VIVA IMPs",
                  totalPages: 15,
                  readPages: 10,
                },
                {
                  type: "QBANK",
                  title: "DS Exam-Week Question Bank",
                  totalPages: 18,
                  readPages: 12,
                },
                {
                  type: "LMR",
                  title: "DS Last Minute Revision PDF",
                  totalPages: 12,
                  readPages: 8,
                },
              ],
            },
            modules: {
              create: [
                { module: "Graphs & Traversals (BFS/DFS)", quizScore: 48, labScore: 65 },
                { module: "Trees & AVL Rotations", quizScore: 60, labScore: 72 },
                { module: "Linked Lists & Stacks", quizScore: 78, labScore: 84 },
                { module: "Hashing & Searching", quizScore: 71, labScore: 76 },
              ],
            },
          },
          {
            name: "Digital Logic & Computer Architecture",
            code: "CE302",
            materials: {
              create: [
                {
                  type: "BH_NOTES",
                  title: "DLCA Complete BH Notes",
                  totalPages: 48,
                  readPages: 38,
                },
                {
                  type: "PYQ",
                  title: "GU DLCA Question Paper — Nov 2025",
                  totalPages: 10,
                  readPages: 10,
                },
                {
                  type: "PYQ",
                  title: "GU DLCA Question Paper — May 2025",
                  totalPages: 10,
                  readPages: 5,
                },
                {
                  type: "VIVA",
                  title: "DLCA VIVA Questions",
                  totalPages: 10,
                  readPages: 8,
                },
                {
                  type: "QBANK",
                  title: "DLCA Question Bank",
                  totalPages: 16,
                  readPages: 12,
                },
                {
                  type: "LMR",
                  title: "DLCA LMR Sheet",
                  totalPages: 12,
                  readPages: 8,
                },
              ],
            },
            modules: {
              create: [
                { module: "K-Maps & Combinational Circuits", quizScore: 75, labScore: 82 },
                { module: "Pipelining & Cache Mapping", quizScore: 56, labScore: 68 },
              ],
            },
          },
        ],
      },
      artifacts: {
        create: [
          {
            id: "art-priya-pluto-ds-avl",
            agent: "PLUTO",
            type: "NOTE",
            title: "AVL Trees & Graph Traversal Cheat Sheet",
            subject: "Data Structures",
            createdAt: daysFromNow(-2, 15),
            content:
              "### AVL Rotations & Graph Traversals\n\n" +
              "- **Balance Factor:** `BF = height(left) - height(right)` must stay in `{-1, 0, +1}`.\n" +
              "- **Rotations:** LL (Right rotate), RR (Left rotate), LR (Left then Right), RL (Right then Left).\n" +
              "- **BFS vs DFS:** BFS uses Queue `O(V + E)` for shortest unweighted path; DFS uses Stack/Recursion for topological sort & cycle detection.",
          },
          {
            id: "art-priya-kabir-ds-graphs",
            agent: "KABIR",
            type: "QBANK",
            title: "Graphs & Trees Exam-Week IMP Pack",
            subject: "Data Structures",
            createdAt: daysFromNow(-1, 13),
            content:
              "### Kabir DS Exam-Week IMP Pack\n\n" +
              "- **Q1:** Construct an AVL tree step-by-step for keys `14, 17, 11, 7, 53, 4, 13, 12, 8`.\n" +
              "- **Q2:** Trace Prim's and Kruskal's MST algorithms on a 6-vertex weighted graph.\n" +
              "- **Q3:** Write BFS and DFS adjacency-list algorithms and analyze time complexity.",
          },
          {
            id: "art-priya-lilic-ds-dijkstra",
            agent: "LILIC",
            type: "DOUBT",
            title: "Dijkstra vs Bellman-Ford Complexity Doubt",
            subject: "Data Structures",
            createdAt: daysFromNow(-1, 19),
            content:
              "### Lilic Breakdown: Dijkstra vs Bellman-Ford\n\n" +
              "- **Dijkstra** is greedy and assumes non-negative edge weights (`O((V + E) log V)` with min-heap).\n" +
              "- **Bellman-Ford** relaxes all edges `V - 1` times (`O(V * E)`), handles negative weights, and detects negative-weight cycles on the `V`-th pass.",
          },
        ],
      },
      studyTasks: {
        create: [
          {
            title: "Practice BFS, DFS & Topological Sort Trace",
            description: "Target weakest DS module (48% quiz) before exam.",
            subject: "Data Structures",
            dueDate: daysFromNow(0, 17),
            status: "PENDING",
            priority: "HIGH",
          },
          {
            title: "Review AVL LL/RR/LR/RL Rotations from Pluto Note",
            description: "Solve 3 insertion/deletion numericals.",
            subject: "Data Structures",
            dueDate: daysFromNow(0, 21),
            status: "PENDING",
            priority: "HIGH",
          },
          {
            title: "Finish Remaining GU May 2025 DS PYQ Paper",
            description: "Complete paper 2/2 and check answers.",
            subject: "Data Structures",
            dueDate: daysFromNow(1, 16),
            status: "PENDING",
            priority: "MEDIUM",
          },
          {
            title: "Revise Pipelining Hazards for DLCA",
            description: "Focus on RAW/WAR/WAW hazards and cache associativity.",
            subject: "Digital Logic & Computer Architecture",
            dueDate: daysFromNow(3, 18),
            status: "PENDING",
            priority: "MEDIUM",
          },
          {
            title: "Completed Linked List & Stack Lab Programs",
            description: "Verified infix-to-postfix and doubly linked list operations.",
            subject: "Data Structures",
            dueDate: daysFromNow(-1, 18),
            status: "COMPLETED",
            priority: "LOW",
          },
        ],
      },
      exams: {
        create: [
          {
            subject: "Data Structures",
            examType: "End-Semester",
            examDate: daysFromNow(2, 10),
          },
          {
            subject: "Digital Logic & Computer Architecture",
            examType: "End-Semester",
            examDate: daysFromNow(6, 10),
          },
        ],
      },
    },
  });

  // ---------------------------------------------------------------------------
  // PERSONA 3: AARAV MEHTA (Sem 5, Consistent learner, CN 90%)
  // ---------------------------------------------------------------------------
  await prisma.student.create({
    data: {
      id: "aarav-mehta",
      name: "Aarav Mehta",
      semester: 5,
      branch: "Computer Engineering",
      university: "Pune University",
      avatar: "AM",
      weeklyReadingHours: 14.5,
      weeklyReadingTarget: 14,
      studyStreak: 18,
      subjects: {
        create: [
          {
            name: "Computer Networks",
            code: "SPPU501",
            materials: {
              create: [
                {
                  type: "BH_NOTES",
                  title: "CN Complete BH Notes (SPPU)",
                  totalPages: 60,
                  readPages: 56,
                },
                {
                  type: "PYQ",
                  title: "SPPU CN Paper — Nov 2025",
                  totalPages: 10,
                  readPages: 10,
                },
                {
                  type: "PYQ",
                  title: "SPPU CN Paper — May 2025",
                  totalPages: 10,
                  readPages: 10,
                },
                {
                  type: "PYQ",
                  title: "SPPU CN Paper — Nov 2024",
                  totalPages: 10,
                  readPages: 10,
                },
                {
                  type: "VIVA",
                  title: "CN Oral & Practical VIVA Bank",
                  totalPages: 16,
                  readPages: 14,
                },
                {
                  type: "QBANK",
                  title: "CN Comprehensive Question Bank",
                  totalPages: 20,
                  readPages: 17,
                },
                {
                  type: "LMR",
                  title: "CN LMR Quick Guide",
                  totalPages: 14,
                  readPages: 9,
                },
              ],
            },
            modules: {
              create: [
                { module: "TCP/IP & Congestion Control", quizScore: 88, labScore: 92 },
                { module: "Routing Algorithms (OSPF/BGP)", quizScore: 84, labScore: 90 },
                { module: "Application Layer Protocols", quizScore: 94, labScore: 95 },
                { module: "Data Link & Subnetting", quizScore: 79, labScore: 88 },
              ],
            },
          },
          {
            name: "Theory of Computation",
            code: "SPPU502",
            materials: {
              create: [
                {
                  type: "BH_NOTES",
                  title: "TOC Complete BH Notes",
                  totalPages: 50,
                  readPages: 44,
                },
                {
                  type: "PYQ",
                  title: "SPPU TOC Paper — Nov 2025",
                  totalPages: 10,
                  readPages: 10,
                },
                {
                  type: "PYQ",
                  title: "SPPU TOC Paper — May 2025",
                  totalPages: 10,
                  readPages: 10,
                },
                {
                  type: "VIVA",
                  title: "TOC VIVA Concepts",
                  totalPages: 12,
                  readPages: 10,
                },
                {
                  type: "QBANK",
                  title: "TOC Problem Bank",
                  totalPages: 18,
                  readPages: 14,
                },
                {
                  type: "LMR",
                  title: "TOC LMR Summary",
                  totalPages: 10,
                  readPages: 8,
                },
              ],
            },
            modules: {
              create: [
                { module: "DFA/NFA & Regular Expressions", quizScore: 90, labScore: 92 },
                { module: "CFG & Pushdown Automata", quizScore: 82, labScore: 85 },
                { module: "Turing Machines & Decidability", quizScore: 76, labScore: 80 },
              ],
            },
          },
        ],
      },
      artifacts: {
        create: [
          {
            id: "art-aarav-pluto-cn-tcp",
            agent: "PLUTO",
            type: "NOTE",
            title: "TCP Congestion Control & Subnetting Summary",
            subject: "Computer Networks",
            createdAt: daysFromNow(-3, 10),
            content:
              "### TCP Congestion Control & VLSM Subnetting\n\n" +
              "- **Slow Start:** `cwnd` doubles every RTT until `ssthresh`.\n" +
              "- **Congestion Avoidance (AIMD):** `cwnd` increases linearly by 1 MSS per RTT.\n" +
              "- **Fast Retransmit / Recovery:** 3 duplicate ACKs halve `cwnd` instead of resetting to 1 MSS (unlike timeout).",
          },
          {
            id: "art-aarav-kabir-cn-pyq",
            agent: "KABIR",
            type: "PYQ_PACK",
            title: "Computer Networks Full-Syllabus PYQ & VIVA Pack",
            subject: "Computer Networks",
            createdAt: daysFromNow(-2, 12),
            content:
              "### Kabir SPPU CN PYQ & VIVA Pack\n\n" +
              "- Repeated 8-mark questions across 3 SPPU papers: TCP 3-way handshake & state diagram, OSPF vs RIP vs BGP, CIDR subnet allocation.\n" +
              "- VIVA rapid-fire: DNS iterative vs recursive, ARP vs RARP, NAT port translation.",
          },
          {
            id: "art-aarav-lilic-cn-bgp",
            agent: "LILIC",
            type: "DOUBT",
            title: "BGP Path Selection vs OSPF Link-State",
            subject: "Computer Networks",
            createdAt: daysFromNow(-1, 16),
            content:
              "### Lilic Explanation: Intra-AS (OSPF) vs Inter-AS (BGP)\n\n" +
              "- **OSPF** runs Dijkstra inside an Autonomous System to optimize link-state cost.\n" +
              "- **BGP** is a path-vector protocol between Autonomous Systems prioritizing policy, AS-PATH length, and LOCAL_PREF.",
          },
        ],
      },
      studyTasks: {
        create: [
          {
            title: "Complete Remaining 4 Pages of CN BH Notes (HTTP/3 & QUIC)",
            description: "Wrap up final 7% of BH Notes to hit 100% completion.",
            subject: "Computer Networks",
            dueDate: daysFromNow(0, 19),
            status: "PENDING",
            priority: "LOW",
          },
          {
            title: "Solve Turing Machine Decidability Mock Set",
            description: "Polish weakest TOC module (76% quiz) ahead of finals.",
            subject: "Theory of Computation",
            dueDate: daysFromNow(2, 18),
            status: "PENDING",
            priority: "MEDIUM",
          },
          {
            title: "Final VIVA Mock Review from Kabir CN Pack",
            description: "Quick 30-minute oral recall drill.",
            subject: "Computer Networks",
            dueDate: daysFromNow(5, 17),
            status: "PENDING",
            priority: "LOW",
          },
          {
            title: "Solved All 3 SPPU CN PYQ Papers",
            description: "Scored 88%+ across timed mock evaluations.",
            subject: "Computer Networks",
            dueDate: daysFromNow(-2, 18),
            status: "COMPLETED",
            priority: "HIGH",
          },
        ],
      },
      exams: {
        create: [
          {
            subject: "Computer Networks",
            examType: "End-Semester",
            examDate: daysFromNow(9, 10),
          },
          {
            subject: "Theory of Computation",
            examType: "End-Semester",
            examDate: daysFromNow(15, 10),
          },
        ],
      },
    },
  });
}

async function main() {
  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  const databaseUrl = process.env.DATABASE_URL?.trim();
  const remoteUrl =
    tursoUrl && tursoUrl.length > 0
      ? tursoUrl
      : databaseUrl && (databaseUrl.startsWith("libsql://") || databaseUrl.startsWith("https://"))
        ? databaseUrl
        : null;

  const prisma = remoteUrl
    ? new PrismaClient({
        adapter: new PrismaLibSQL({
          url: remoteUrl,
          authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
        }),
      })
    : new PrismaClient();

  try {
    await seedDatabase(prisma);
    const count = await prisma.student.count();
    console.log(`Seeded ${count} student personas successfully.`);
  } finally {
    await prisma.$disconnect();
  }
}

// Run CLI only when invoked directly via `tsx prisma/seed.ts`
const isDirectRun =
  typeof process !== "undefined" &&
  process.argv[1] &&
  (process.argv[1].endsWith("seed.ts") || process.argv[1].endsWith("seed.js"));

if (isDirectRun) {
  main().catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  });
}
