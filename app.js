// Global variables
let currentSubject = '';
let currentSection = '';
let currentMode = '';
let questions = [];
let currentQuestionIndex = 0;
let score = 0;
let wrongAnswers = 0;
let filteredQuestions = [];
let currentStreak = 0;
let bestStreak = 0;
let startTime = null;
let timerInterval = null;
let questionsToRepeat = [];
let uniqueQuestionsAnswered = 0;
let TOTAL_LIVES = 3;
let answerLocked = false;
let isFlashcardMode = false;
let currentFlashcardIndex = 0;
let flashcardRevealed = false;

// Constants
const MIN_REPEAT_DELAY = 2;
const MAX_REPEAT_DELAY = 5;
const SUBJECTS = ['math', 'spanish', 'science', 'government', 'psychology', 'english'];
const SECTIONS_PER_SUBJECT = 10;

// Utility functions
function getRandomRepeatDelay() {
    return Math.floor(Math.random() * (MAX_REPEAT_DELAY - MIN_REPEAT_DELAY + 1)) + MIN_REPEAT_DELAY;
}

function updateLives() {
    if (TOTAL_LIVES === -1) {
        document.getElementById('lives-left').textContent = '∞';
    } else {
        const livesDisplay = '❤️'.repeat(Math.max(0, TOTAL_LIVES - wrongAnswers));
        document.getElementById('lives-left').textContent = livesDisplay || '💀';
    }
}

function updateTimer() {
    if (!startTime) return;
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    const timeDisplay = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    
    const timeElement = document.getElementById('elapsed-time') || document.getElementById('flashcard-time');
    if (timeElement) {
        timeElement.textContent = timeDisplay;
    }
}

// Navigation functions
function selectSubject(subject) {
    currentSubject = subject;
    document.getElementById('subject-selection').style.display = 'none';
    document.getElementById('section-selection').style.display = 'block';
    
    document.getElementById('subject-title').textContent = `${subject.charAt(0).toUpperCase() + subject.slice(1)} - Select Section`;
    
    const sectionButtons = document.getElementById('section-buttons');
    sectionButtons.innerHTML = '';
    
    for (let i = 1; i <= SECTIONS_PER_SUBJECT; i++) {
        const button = document.createElement('button');
        button.className = 'selection-button';
        button.textContent = `Section ${i}`;
        button.onclick = () => selectSection(i);
        sectionButtons.appendChild(button);
    }
}

function selectSection(section) {
    currentSection = section;
    document.getElementById('section-selection').style.display = 'none';
    document.getElementById('mode-selection').style.display = 'block';
}

function selectMode(mode) {
    // Remove previous selections
    document.querySelectorAll('#mode-selection .selection-button').forEach(btn => {
        btn.classList.remove('selected');
    });
    
    // Mark current selection
    event.target.classList.add('selected');
    currentMode = mode;
    
    // Enable start button
    document.getElementById('start-button').disabled = false;
}

function goBackToSubjects() {
    document.getElementById('section-selection').style.display = 'none';
    document.getElementById('subject-selection').style.display = 'block';
    currentSubject = '';
}

function goBackToSections() {
    document.getElementById('mode-selection').style.display = 'none';
    document.getElementById('section-selection').style.display = 'block';
    currentMode = '';
    document.getElementById('start-button').disabled = true;
    document.querySelectorAll('#mode-selection .selection-button').forEach(btn => {
        btn.classList.remove('selected');
    });
}

function goBackToModes() {
    hideAllScreens();
    document.getElementById('mode-selection').style.display = 'block';
    clearInterval(timerInterval);
    resetGameState();
}

function resetToModes() {
    hideAllScreens();
    document.getElementById('mode-selection').style.display = 'block';
    resetGameState();
}

function resetToHome() {
    hideAllScreens();
    document.getElementById('subject-selection').style.display = 'block';
    resetGameState();
    currentSubject = '';
    currentSection = '';
    currentMode = '';
    document.getElementById('start-button').disabled = true;
}

function hideAllScreens() {
    const screens = ['subject-selection', 'section-selection', 'mode-selection', 'quiz', 'flashcards', 'game-over'];
    screens.forEach(screen => {
        document.getElementById(screen).style.display = 'none';
    });
}

function resetGameState() {
    clearInterval(timerInterval);
    currentQuestionIndex = 0;
    score = 0;
    wrongAnswers = 0;
    currentStreak = 0;
    bestStreak = 0;
    startTime = null;
    questionsToRepeat = [];
    uniqueQuestionsAnswered = 0;
    answerLocked = false;
    isFlashcardMode = false;
    currentFlashcardIndex = 0;
    flashcardRevealed = false;
}

// Question loading
async function loadQuestions() {
    const filename = `questions/${currentSubject}/section${currentSection}.json`;
    try {
        const response = await fetch(filename);
        if (!response.ok) {
            throw new Error(`Failed to load questions from ${filename}`);
        }
        const data = await response.json();
        questions = Array.isArray(data) ? data : (data.questions || []);
        
        if (questions.length === 0) {
            throw new Error('No questions found in file');
        }
        
        return true;
    } catch (error) {
        console.error('Error loading questions:', error);
        alert(`Failed to load questions for ${currentSubject} section ${currentSection}. Please ensure the question file exists.`);
        return false;
    }
}

// Main start function
async function startStudyMode() {
    if (!currentSubject || !currentSection || !currentMode) {
        alert('Please select subject, section, and mode first.');
        return;
    }

    const questionsLoaded = await loadQuestions();
    if (!questionsLoaded) return;

    // Set up game based on mode
    switch (currentMode) {
        case '3-hearts':
            TOTAL_LIVES = 3;
            startQuizMode();
            break;
        case '5-hearts':
            TOTAL_LIVES = 5;
            startQuizMode();
            break;
        case 'infinite':
            TOTAL_LIVES = -1;
            startQuizMode();
            break;
        case 'fill-blank':
            TOTAL_LIVES = -1;
            startFillBlankMode();
            break;
        case 'flashcards':
            startFlashcardMode();
            break;
    }
}

function startQuizMode() {
    resetGameState();
    isFlashcardMode = false;

    // Shuffle questions
    filteredQuestions = [...questions];
    for (let i = filteredQuestions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [filteredQuestions[i], filteredQuestions[j]] = [filteredQuestions[j], filteredQuestions[i]];
    }

    updateLives();
    hideAllScreens();
    document.getElementById('quiz').style.display = 'block';
    document.getElementById('fill-blank-input').style.display = 'none';

    startTime = Date.now();
    timerInterval = setInterval(updateTimer, 1000);

    loadQuestion();
}

function startFillBlankMode() {
    resetGameState();
    isFlashcardMode = false;

    // Shuffle questions
    filteredQuestions = [...questions];
    for (let i = filteredQuestions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [filteredQuestions[i], filteredQuestions[j]] = [filteredQuestions[j], filteredQuestions[i]];
    }

    updateLives();
    hideAllScreens();
    document.getElementById('quiz').style.display = 'block';
    document.getElementById('choices').style.display = 'none';
    document.getElementById('fill-blank-input').style.display = 'block';

    startTime = Date.now();
    timerInterval = setInterval(updateTimer, 1000);

    loadFillBlankQuestion();
}

function startFlashcardMode() {
    resetGameState();
    isFlashcardMode = true;

    // Shuffle questions
    filteredQuestions = [...questions];
    for (let i = filteredQuestions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [filteredQuestions[i], filteredQuestions[j]] = [filteredQuestions[j], filteredQuestions[i]];
    }

    hideAllScreens();
    document.getElementById('flashcards').style.display = 'block';

    startTime = Date.now();
    timerInterval = setInterval(updateTimer, 1000);

    loadFlashcard();
}

// Quiz mode functions
function loadQuestion() {
    answerLocked = false;

    if ((TOTAL_LIVES !== -1 && wrongAnswers >= TOTAL_LIVES) || currentQuestionIndex >= filteredQuestions.length) {
        endGame();
        return;
    }

    const questionObj = filteredQuestions[currentQuestionIndex];
    if (!questionObj) {
        endGame();
        return;
    }

    document.getElementById("question").textContent = questionObj.question;
    document.getElementById('choices').style.display = 'block';

    const choicesDiv = document.getElementById("choices");
    choicesDiv.innerHTML = '';

    questionObj.choices.forEach(choice => {
        const button = document.createElement("button");
        button.textContent = choice;
        button.style.backgroundColor = '#4B9CD3';
        button.style.color = 'white';

        let touchStartY = 0;
        let scrolling = false;

        button.addEventListener('touchstart', (e) => {
            touchStartY = e.touches[0].clientY;
            scrolling = false;
        }, { passive: true });

        button.addEventListener('touchmove', (e) => {
            const touchDiff = Math.abs(e.touches[0].clientY - touchStartY);
            if (touchDiff > 5) {
                scrolling = true;
            }
        }, { passive: true });

        button.addEventListener('touchend', (e) => {
            e.preventDefault();
            if (!button.disabled && !scrolling) {
                checkAnswer(choice);
            }
        });

        button.addEventListener('click', (e) => {
            if (!button.disabled && e.pointerType !== 'touch') {
                checkAnswer(choice);
            }
        });

        button.disabled = false;
        choicesDiv.appendChild(button);
    });
}

// Fill in the blank functions
function loadFillBlankQuestion() {
    answerLocked = false;

    if (currentQuestionIndex >= filteredQuestions.length) {
        endGame();
        return;
    }

    const questionObj = filteredQuestions[currentQuestionIndex];
    if (!questionObj) {
        endGame();
        return;
    }

    document.getElementById("question").textContent = questionObj.question;
    document.getElementById("answer-input").value = '';
    document.getElementById("answer-input").focus();

    // Allow Enter key to submit
    const input = document.getElementById("answer-input");
    input.onkeypress = function(e) {
        if (e.key === 'Enter') {
            submitFillBlank();
        }
    };
}

function submitFillBlank() {
    if (answerLocked) return;
    
    const userAnswer = document.getElementById("answer-input").value.trim();
    if (!userAnswer) {
        alert('Please enter an answer before submitting.');
        return;
    }

    checkFillBlankAnswer(userAnswer);
}

function checkFillBlankAnswer(userAnswer) {
    if (answerLocked) return;
    answerLocked = true;

    const questionObj = filteredQuestions[currentQuestionIndex];
    const correctAnswer = questionObj.choices[questionObj.correct];
    const isCorrect = userAnswer.toLowerCase() === correctAnswer.toLowerCase();

    // Check if this is a repeated question
    const isRepeatedQuestion = questionsToRepeat.some(q => q.question === questionObj);
    if (!isRepeatedQuestion) {
        uniqueQuestionsAnswered++;
    }

    // Update score and streak
    if (isCorrect) {
        score++;
        currentStreak++;
        bestStreak = Math.max(bestStreak, currentStreak);
    } else {
        currentStreak = 0;
        // Add the current question to repeat later
        questionsToRepeat.push({
            question: questionObj,
            insertAt: currentQuestionIndex + getRandomRepeatDelay()
        });
    }

    // Show feedback modal
    showFeedbackModal(isCorrect, correctAnswer, questionObj.explanation);
    
    // Update stats display
    document.getElementById('current-score').textContent = score;
}

// Answer checking function for multiple choice
function checkAnswer(selected) {
    if (answerLocked) return;
    answerLocked = true;

    const questionObj = filteredQuestions[currentQuestionIndex];
    const buttons = document.querySelectorAll('#choices button');
    const isCorrect = selected === questionObj.choices[questionObj.correct];

    // Check if this is a repeated question
    const isRepeatedQuestion = questionsToRepeat.some(q => q.question === questionObj);
    if (!isRepeatedQuestion) {
        uniqueQuestionsAnswered++;
    }

    // Disable all buttons
    buttons.forEach(button => button.disabled = true);

    // Update score and streak
    if (isCorrect) {
        score++;
        currentStreak++;
        bestStreak = Math.max(bestStreak, currentStreak);
    } else {
        wrongAnswers++;
        currentStreak = 0;
        updateLives();
        // Add the current question to repeat later (only if player still has lives or unlimited mode)
        if (TOTAL_LIVES === -1 || wrongAnswers < TOTAL_LIVES) {
            questionsToRepeat.push({
                question: questionObj,
                insertAt: currentQuestionIndex + getRandomRepeatDelay()
            });
        }
    }

    // Show feedback modal
    showFeedbackModal(isCorrect, questionObj.choices[questionObj.correct], questionObj.explanation);
    
    // Update stats display
    document.getElementById('current-score').textContent = score;
}

// Feedback modal function
function showFeedbackModal(isCorrect, correctAnswer, explanation) {
    const modalHtml = `
        <div class="modal-backdrop"></div>
        <div class="feedback-modal">
            <div class="feedback-header" style="color: ${isCorrect ? '#28a745' : '#EF426F'}; font-size: 1.3em; font-weight: bold;">
                ${isCorrect ? '✅ Correct!' : '❌ Incorrect'}
            </div>
            ${!isCorrect ? `
                <div style="margin-top: 10px;">
                    <div>The correct answer was:</div>
                    <div style="font-weight: bold;">${correctAnswer}</div>
                </div>
            ` : ''}
            ${explanation ? `
                <div class="explanation-content">
                    <div style="font-weight: bold; margin-bottom: 5px;">Explanation:</div>
                    ${explanation}
                </div>
            ` : ''}
            <button onclick="nextQuestion()" class="next-button">
                Next Question
            </button>
        </div>
    `;

    // Add modal to page
    const modalContainer = document.createElement('div');
    modalContainer.innerHTML = modalHtml;
    document.body.appendChild(modalContainer);

    // Show backdrop
    setTimeout(() => {
        document.querySelector('.modal-backdrop').style.display = 'block';
    }, 100);
}

// Next question function
function nextQuestion() {
    // Remove modal and backdrop
    const modalElements = document.querySelectorAll('.modal-backdrop, .feedback-modal');
    modalElements.forEach(el => el.parentElement.remove());

    currentQuestionIndex++;

    // Check if we need to insert any repeat questions
    if (questionsToRepeat.length > 0) {
        const repeatIndex = questionsToRepeat.findIndex(q => q.insertAt === currentQuestionIndex);
        if (repeatIndex !== -1) {
            const repeatQuestion = questionsToRepeat[repeatIndex].question;
            filteredQuestions.splice(currentQuestionIndex, 0, repeatQuestion);
            questionsToRepeat.splice(repeatIndex, 1);
        }
    }

    if (currentMode === 'fill-blank') {
        loadFillBlankQuestion();
    } else {
        loadQuestion();
    }
}

// Flashcard functions
function loadFlashcard() {
    if (currentFlashcardIndex >= filteredQuestions.length) {
        endGame();
        return;
    }

    const questionObj = filteredQuestions[currentFlashcardIndex];
    document.getElementById('flashcard-question').textContent = questionObj.question;
    document.getElementById('flashcard-answer').textContent = questionObj.choices[questionObj.correct];
    
    // Reset flashcard state
    flashcardRevealed = false;
    document.getElementById('flashcard-answer').style.display = 'none';
    document.querySelector('.flip-instruction').style.display = 'block';

    // Update counter
    document.getElementById('card-counter').textContent = `${currentFlashcardIndex + 1}/${filteredQuestions.length}`;

    // Update navigation buttons
    document.getElementById('prev-button').disabled = currentFlashcardIndex === 0;
    document.getElementById('next-button').disabled = currentFlashcardIndex === filteredQuestions.length - 1;
}

function flipCard() {
    if (!flashcardRevealed) {
        document.getElementById('flashcard-answer').style.display = 'block';
        document.querySelector('.flip-instruction').style.display = 'none';
        flashcardRevealed = true;
    }
}

function previousCard() {
    if (currentFlashcardIndex > 0) {
        currentFlashcardIndex--;
        loadFlashcard();
    }
}

function nextCard() {
    if (currentFlashcardIndex < filteredQuestions.length - 1) {
        currentFlashcardIndex++;
        loadFlashcard();
    } else {
        // End of flashcards
        endGame();
    }
}

// End game function
function endGame() {
    clearInterval(timerInterval);
    const finalTime = document.getElementById('elapsed-time')?.textContent || 
                     document.getElementById('flashcard-time')?.textContent || '0:00';
    
    hideAllScreens();
    document.getElementById("game-over").style.display = "block";

    let totalQuestions, accuracy, gameModeText, completionMessage;

    if (isFlashcardMode) {
        totalQuestions = filteredQuestions.length;
        accuracy = 100; // All flashcards are "completed"
        gameModeText = 'Flashcards';
        completionMessage = 'All flashcards reviewed!';
        document.getElementById("final-score").textContent = `${currentFlashcardIndex + 1}/${totalQuestions}`;
    } else {
        totalQuestions = uniqueQuestionsAnswered;
        accuracy = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
        gameModeText = currentMode === 'fill-blank' ? 'Fill in the Blank' :
                      TOTAL_LIVES === -1 ? 'Unlimited Lives' : `${TOTAL_LIVES} Lives`;
        completionMessage = (TOTAL_LIVES !== -1 && wrongAnswers >= TOTAL_LIVES) ? 
                           'Game Over - Out of Lives!' : 'Quiz Complete!';
        document.getElementById("final-score").textContent = score;
    }

    // Update final stats
    document.getElementById("final-streak").textContent = bestStreak;
    document.getElementById("final-time").textContent = finalTime;

    // Show accuracy info
    document.getElementById("accuracy-info").innerHTML = `
        <p><strong>${isFlashcardMode ? 'Flashcards Reviewed' : `You answered ${score} out of ${totalQuestions} questions correctly`}</strong></p>
        ${!isFlashcardMode ? `<p>Accuracy: ${accuracy}%</p>` : ''}
        <p>Game Mode: ${gameModeText}</p>
        <p style="color: ${completionMessage.includes('Game Over') ? '#EF426F' : '#00594C'}; font-weight: bold; margin-top: 10px;">${completionMessage}</p>
        <p>Subject: ${currentSubject.charAt(0).toUpperCase() + currentSubject.slice(1)} - Section ${currentSection}</p>
    `;
}

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    // Set up initial display
    hideAllScreens();
    document.getElementById('subject-selection').style.display = 'block';
});