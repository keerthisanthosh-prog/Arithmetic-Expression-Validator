
const input = document.getElementById("expression");
const validateBtn = document.getElementById("validateBtn");
const result = document.getElementById("result");
const processing = document.getElementById("processing");
const stackDisplay = document.getElementById("stack");

const grammar = {
    E: ["T E'"],
    "E'": ["+ T E'", "- T E'", "ε"],
    T: ["F T'"],
    "T'": ["* F T'", "/ F T'", "ε"],
    F: ["( E )", "id", "num"]
};

const terminals = ["+", "-", "*", "/", "(", ")"];
const nonTerminals = ["E", "E'", "T", "T'", "F"];

function tokenize(expression) {
    const pattern = /\s*([a-zA-Z_][a-zA-Z0-9_]*|\d+(?:\.\d+)?|[()+*/-])/gy;
    const tokens = [];
    let position = 0;

    while (position < expression.length) {
        pattern.lastIndex = position;
        const match = pattern.exec(expression);

        if (!match) {
            if (/^\s*$/.test(expression.slice(position))) break;
            throw new Error("Invalid character at position " + (position + 1));
        }

        const value = match[1];
        let type;

        if (/^[a-zA-Z_]/.test(value)) {
            type = "id";
        } else if (/^\d/.test(value)) {
            type = "num";
        } else {
            type = value;
        }

        tokens.push({ value, type });
        position = pattern.lastIndex;
    }

    return tokens;
}

function getProduction(symbol, lookahead) {
    const table = {
        E: {
            id: "T E'",
            num: "T E'",
            "(": "T E'"
        },
        "E'": {
            "+": "+ T E'",
            "-": "- T E'",
            ")": "ε",
            "$": "ε"
        },
        T: {
            id: "F T'",
            num: "F T'",
            "(": "F T'"
        },
        "T'": {
            "*": "* F T'",
            "/": "/ F T'",
            "+": "ε",
            "-": "ε",
            ")": "ε",
            "$": "ε"
        },
        F: {
            "(": "( E )",
            id: "id",
            num: "num"
        }
    };

    return table[symbol]?.[lookahead] ?? null;
}

function runPDA(expression) {
    const steps = [];
    const stack = ["Z0", "E"];
    let position = 0;
    let state = "q0";

    const tokens = tokenize(expression);
    const symbols = [...tokens, { value: "$", type: "$" }];

    steps.push({
        state,
        input: expression,
        action: "Initialize PDA",
        stack: [...stack]
    });

    let count = 0;

    while (stack.length > 0 && count < 500) {
        count++;

        const top = stack.pop();
        const current = symbols[position];
        const lookahead = current.type;

        if (top === "Z0") {
            if (lookahead === "$") {
                steps.push({
                    state: "qf",
                    input: "$",
                    action: "δ(q0, ε, Z0) → (qf, ε): Accept",
                    stack: []
                });
                state = "qf";
                return { valid: true, steps, stack, state };
            }

            throw new Error("Unexpected input after expression.");
        }

        if (nonTerminals.includes(top)) {
            const production = getProduction(top, lookahead);

            if (production === null) {
                throw new Error(
                    "No production for " + top +
                    " with lookahead " + current.value
                );
            }

            if (production !== "ε") {
                const parts = production.split(" ").reverse();
                stack.push(...parts);
            }

            steps.push({
                state,
                input: current.value,
                action: "δ(q0, ε, " + top + ") → " +
                    "(q0, " + production + ")",
                stack: [...stack]
            });

        } else if (top === "id" || top === "num") {
            if (lookahead !== top) {
                throw new Error("Expected " + top + ".");
            }

            steps.push({
                state,
                input: current.value,
                action: "Match " + top,
                stack: [...stack]
            });

            position++;

        } else {
            if (current.value !== top) {
                throw new Error(
                    "Expected '" + top +
                    "' but found '" + current.value + "'."
                );
            }

            steps.push({
                state,
                input: current.value,
                action: "δ(q0, " + top + ", " + top + ") → (q0, ε)",
                stack: [...stack]
            });

            position++;
        }
    }

    throw new Error("PDA processing limit exceeded.");
}

function validate() {
    processing.innerHTML = "";
    stackDisplay.textContent = "Processing...";
    result.textContent = "Processing...";
    result.style.color = "#263b50";

    try {
        const expression = input.value;

        if (!expression.trim()) {
            throw new Error("Please enter an expression.");
        }

        const output = runPDA(expression);

        result.textContent = "STRING ACCEPTED ✓";
        result.style.color = "#16834a";

        processing.innerHTML = `
            <p><strong>Initial State:</strong> q0</p>
            <p><strong>Final State:</strong> ${output.state}</p>
            <p><strong>Transitions:</strong></p>
            ${output.steps.map((step, index) => `
                <p>${index + 1}. State: ${step.state}</p>
                <p>Input: ${step.input}</p>
                <p>${step.action}</p>
                <p>Stack: ${step.stack.join(" , ") || "Empty"}</p>
                <hr>
            `).join("")}
        `;

        stackDisplay.textContent = "Z0 removed – Stack empty – Accepted";

    } catch (error) {
        result.textContent = "STRING REJECTED ✗ " + error.message;
        result.style.color = "#c0392b";

        processing.innerHTML = `
            <p><strong>Current State:</strong> q0</p>
            <p><strong>Result:</strong> Rejected</p>
            <p><strong>Reason:</strong> ${error.message}</p>
        `;

        stackDisplay.textContent = "Input rejected";
    }
}

validateBtn.addEventListener("click", validate);

input.addEventListener("keydown", event => {
    if (event.key === "Enter") validate();
});

document.querySelectorAll(".example").forEach(button => {
    button.addEventListener("click", () => {
        input.value = button.dataset.expression;
        validate();
    });
});
