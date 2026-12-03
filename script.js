/* =========================================
   1. RIFERIMENTI AGLI ELEMENTI DELLA PAGINA
========================================= */
const boardElement = document.getElementById("chessboard");
const statusElement = document.getElementById("game-status");
const moveListElement = document.getElementById("move-list");
const feedbackElement = document.getElementById("exercise-feedback");

if (typeof Chess === "undefined") {
    statusElement.textContent = "La scacchiera richiede una connessione Internet per caricare la libreria delle regole.";
} else {

/* =========================================
   2. STATO DELLA PARTITA E LEZIONE GUIDATA
========================================= */
const game = new Chess();
const lesson = [
    { from: "e2", to: "e4", san: "e4" },
    { from: "e7", to: "e5", san: "e5" },
    { from: "g1", to: "f3", san: "Nf3" },
    { from: "b8", to: "c6", san: "Nc6" },
    { from: "f1", to: "c4", san: "Bc4" }
];
let lessonIndex = 0;
let guided = true;
let selectedSquare = null;
let legalTargets = [];
let history = [];
let puzzleMode = false;
const puzzleFen = "7k/8/5KQ1/8/8/8/8/8 w - - 0 1";
const puzzleSolution = { from: "g6", to: "g7" };

/* Simboli Unicode dei pezzi bianchi e neri. */
const pieces = {
    wk:"♔", wq:"♕", wr:"♖", wb:"♗", wn:"♘", wp:"♙",
    bk:"♚", bq:"♛", br:"♜", bb:"♝", bn:"♞", bp:"♟"
};

/* =========================================
   3. DISEGNO DELLA SCACCHIERA
========================================= */
function renderBoard() {
    boardElement.innerHTML = "";
    const board = game.board();

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const squareName = "abcdefgh"[col] + (8 - row);
            const piece = board[row][col];
            const button = document.createElement("button");
            button.type = "button";
            button.className = "square " + ((row + col) % 2 === 0 ? "light" : "dark");
            button.dataset.square = squareName;
            button.setAttribute("aria-label", squareName);

            if (piece) {
                const color = piece.color === "w" ? "w" : "b";
                button.textContent = pieces[color + piece.type];
            }

            if (selectedSquare === squareName) button.classList.add("selected");
            if (legalTargets.includes(squareName)) {
                button.classList.add(piece ? "capture" : "target");
            }

            button.addEventListener("click", () => handleSquareClick(squareName));
            boardElement.appendChild(button);
        }
    }

    updateStatus();
    updateMoveList();
}

/* =========================================
   4. AGGIORNAMENTO DELLO STATO E DELLE MOSSE
========================================= */
function updateStatus() {
    if (game.in_checkmate()) {
        statusElement.textContent = "Scacco matto! " + (game.turn() === "w" ? "Vincono il Nero." : "Vincono il Bianco.");
    } else if (game.in_stalemate()) {
        statusElement.textContent = "Patta per stallo.";
    } else if (game.in_draw()) {
        statusElement.textContent = "La partita è patta.";
    } else {
        statusElement.textContent = (game.turn() === "w" ? "Tocca al Bianco" : "Tocca al Nero") +
            (game.in_check() ? " — Scacco!" : "");
    }
}

function updateMoveList() {
    const moves = game.history();
    if (moves.length === 0) {
        moveListElement.textContent = "Nessuna mossa ancora.";
        return;
    }
    const lines = [];
    for (let i = 0; i < moves.length; i += 2) {
        lines.push((Math.floor(i / 2) + 1) + ". " + moves[i] + (moves[i + 1] ? " " + moves[i + 1] : ""));
    }
    moveListElement.textContent = lines.join("   ");
}

/* =========================================
   5. SELEZIONE DEI PEZZI E MOSSE LEGALI
========================================= */
function handleSquareClick(square) {
    if (game.game_over()) return;

    const piece = game.get(square);

    if (selectedSquare && legalTargets.includes(square)) {
        const move = game.move({ from: selectedSquare, to: square, promotion: "q" });
        if (move) {
            history.push(move);
            if (puzzleMode && move.from === puzzleSolution.from && move.to === puzzleSolution.to) {
                feedbackElement.textContent = "Corretto! La donna dà scacco matto.";
            } else if (puzzleMode) {
                feedbackElement.textContent = "Non è la soluzione: prova a cercare uno scacco matto immediato.";
            }
            if (guided && lessonIndex < lesson.length) {
                const expected = lesson[lessonIndex];
                if (move.from === expected.from && move.to === expected.to) {
                    lessonIndex++;
                } else {
                    guided = false;
                }
            }
            selectedSquare = null;
            legalTargets = [];
            renderBoard();
            return;
        }
    }

    if (piece && piece.color === game.turn()) {
        selectedSquare = square;
        legalTargets = game.moves({ square: square, verbose: true }).map(m => m.to);
    } else {
        selectedSquare = null;
        legalTargets = [];
    }
    renderBoard();
}

/* =========================================
   6. PULSANTI: INDIETRO, GUIDA, RIPARTI
========================================= */
document.getElementById("undo-btn").addEventListener("click", () => {
    const undone = game.undo();
    if (undone) {
        history.pop();
        if (guided && lessonIndex > 0) lessonIndex--;
        selectedSquare = null;
        legalTargets = [];
        feedbackElement.textContent = "";
        renderBoard();
    }
});

document.getElementById("next-btn").addEventListener("click", () => {
    if (!guided || lessonIndex >= lesson.length || game.game_over()) return;
    const move = lesson[lessonIndex];
    const played = game.move({ from: move.from, to: move.to, promotion: "q" });
    if (played) {
        history.push(played);
        lessonIndex++;
        selectedSquare = null;
        legalTargets = [];
        renderBoard();
    }
});

document.getElementById("reset-btn").addEventListener("click", () => {
    game.reset();
    lessonIndex = 0;
    guided = true;
    puzzleMode = false;
    selectedSquare = null;
    legalTargets = [];
    feedbackElement.textContent = "";
    renderBoard();
});

document.getElementById("free-btn").addEventListener("click", () => {
    guided = false;
    puzzleMode = false;
    feedbackElement.textContent = "Modalità partita libera: puoi scegliere qualsiasi mossa legale.";
    renderBoard();
});

/* =========================================
   7. ESERCIZIO TATTICO: SCACCO MATTO IN UNA MOSSA
========================================= */
document.getElementById("puzzle-btn").addEventListener("click", () => {
    game.load(puzzleFen);
    lessonIndex = 0;
    guided = false;
    puzzleMode = true;
    selectedSquare = null;
    legalTargets = [];
    feedbackElement.textContent = "Tocca al Bianco: trova lo scacco matto in una mossa.";
    renderBoard();
});

/* Disegna la posizione iniziale al caricamento della pagina. */
renderBoard();
}
