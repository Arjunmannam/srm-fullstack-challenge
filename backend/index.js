const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

/*
Replace with your actual details
*/
const USER_ID = "MANNAMARJUN_24122004";
const EMAIL_ID = "am3547@srmist.edu.in";
const COLLEGE_ROLL_NUMBER = "RA2311028010040";

/*
Helper: Validate X->Y format
Rules from PDF:
- single uppercase letters only
- self loop invalid
- trim spaces first
*/
function isValidEdge(str) {
    const edge = str.trim();

    if (!/^[A-Z]->[A-Z]$/.test(edge)) {
        return false;
    }

    const [parent, child] = edge.split("->");

    if (parent === child) {
        return false;
    }

    return true;
}

/*
Build nested tree object
Example:
A->B, A->C, B->D
{
  A: {
    B: { D: {} },
    C: {}
  }
}
*/
function buildTree(root, graph, visited = new Set()) {
    if (visited.has(root)) return {};

    visited.add(root);

    let children = {};

    if (graph[root]) {
        for (const child of graph[root]) {
            children[child] = buildTree(child, graph, new Set(visited));
        }
    }

    return {
        [root]: children
    };
}

/*
Depth = longest root-to-leaf path (node count)
*/
function calculateDepth(node, graph, visited = new Set()) {
    if (visited.has(node)) return 0;

    visited.add(node);

    if (!graph[node] || graph[node].length === 0) {
        return 1;
    }

    let maxDepth = 0;

    for (const child of graph[node]) {
        maxDepth = Math.max(
            maxDepth,
            calculateDepth(child, graph, new Set(visited))
        );
    }

    return 1 + maxDepth;
}

/*
Cycle Detection using DFS
*/
function hasCycle(node, graph, visiting = new Set(), visited = new Set()) {
    if (visiting.has(node)) return true;
    if (visited.has(node)) return false;

    visiting.add(node);

    if (graph[node]) {
        for (const child of graph[node]) {
            if (hasCycle(child, graph, visiting, visited)) {
                return true;
            }
        }
    }

    visiting.delete(node);
    visited.add(node);

    return false;
}

/*
Main Route
*/
app.post("/bfhl", (req, res) => {
    const inputData = req.body.data || [];

    const invalid_entries = [];
    const duplicate_edges = [];
    const hierarchies = [];

    const seenEdges = new Set();
    const childParentMap = {};
    const graph = {};
    const allNodes = new Set();
    const discardedMultiParent = new Set();

    /*
    STEP 1: Validate + Duplicate + Multi-parent handling
    */
    for (let raw of inputData) {
        if (typeof raw !== "string") {
            invalid_entries.push(String(raw));
            continue;
        }

        const edge = raw.trim();

        if (!isValidEdge(edge)) {
            invalid_entries.push(raw);
            continue;
        }

        if (seenEdges.has(edge)) {
            if (!duplicate_edges.includes(edge)) {
                duplicate_edges.push(edge);
            }
            continue;
        }

        seenEdges.add(edge);

        const [parent, child] = edge.split("->");

        /*
        Multi-parent rule:
        first parent wins
        later silently discarded
        */
        if (childParentMap[child] && childParentMap[child] !== parent) {
            discardedMultiParent.add(edge);
            continue;
        }

        childParentMap[child] = parent;

        if (!graph[parent]) {
            graph[parent] = [];
        }

        graph[parent].push(child);

        allNodes.add(parent);
        allNodes.add(child);
    }

    /*
    STEP 2: Find roots
    Root = node never appears as child
    */
    const childNodes = new Set(Object.keys(childParentMap));
    let roots = [];

    for (const node of allNodes) {
        if (!childNodes.has(node)) {
            roots.push(node);
        }
    }

    /*
    Pure cycle case:
    no valid root → lexicographically smallest node
    */
    if (roots.length === 0 && allNodes.size > 0) {
        roots = [Array.from(allNodes).sort()[0]];
    }

    roots.sort();

    let total_trees = 0;
    let total_cycles = 0;
    let largest_tree_root = "";
    let largestDepth = 0;

    /*
    STEP 3: Build hierarchy objects
    */
    for (const root of roots) {
        const cycle = hasCycle(root, graph);

        if (cycle) {
            total_cycles++;

            hierarchies.push({
                root,
                tree: {},
                has_cycle: true
            });
        } else {
            const tree = buildTree(root, graph);
            const depth = calculateDepth(root, graph);

            total_trees++;

            if (
                depth > largestDepth ||
                (depth === largestDepth &&
                    (largest_tree_root === "" || root < largest_tree_root))
            ) {
                largestDepth = depth;
                largest_tree_root = root;
            }

            hierarchies.push({
                root,
                tree,
                depth
            });
        }
    }

    /*
    Final Response
    */
    res.status(200).json({
        user_id: USER_ID,
        email_id: EMAIL_ID,
        college_roll_number: COLLEGE_ROLL_NUMBER,
        hierarchies,
        invalid_entries,
        duplicate_edges,
        summary: {
            total_trees,
            total_cycles,
            largest_tree_root
        }
    });
});

/*
Test Route
*/
app.get("/", (req, res) => {
    res.send("API is working successfully");
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});