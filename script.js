// 사용자의 고유 Firebase 설정 코드가 여기에 적용되었습니다.
const firebaseConfig = {
  apiKey: "AIzaSyDJ9VL2kVCecU1z78VXir2-EXNoBqu5GmQ",
  authDomain: "zero-to-one-quiz.firebaseapp.com",
  projectId: "zero-to-one-quiz",
  storageBucket: "zero-to-one-quiz.firebasestorage.app",
  messagingSenderId: "626814546561",
  appId: "1:626814546561:web:51f8510e637c3f4dc51380"
};

// Firebase 초기화
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();


// DOM 요소 선택
const startButton = document.getElementById('start-btn');
const nameInput = document.getElementById('name-input');
const quizContainer = document.getElementById('quiz-container');
const startScreen = document.getElementById('start-screen');
const questionElement = document.getElementById('question');
const answerButtonsElement = document.getElementById('answer-buttons');
const nextButton = document.getElementById('next-btn');
const resultScreen = document.getElementById('result-screen');
const restartButton = document.getElementById('restart-btn');
const scoreElement = document.getElementById('score');
const finalScoreElement = document.getElementById('final-score');
const explanationBox = document.getElementById('explanation-box');
const explanationText = document.getElementById('explanation-text');
const progressText = document.getElementById('progress-text');
const progressBarFull = document.getElementById('progress-bar-full');
const incorrectReviewsContainer = document.getElementById('incorrect-reviews');
const userNameElement = document.getElementById('user-name');

// 퀴즈 변수
let shuffledQuestions, currentQuestionIndex, score, incorrectAnswers, userName;
const TOTAL_QUESTIONS = 10;

// 함수: 배열 섞기
function shuffleArray(array) {
    return array.sort(() => Math.random() - 0.5);
}

// 함수: 퀴즈 시작
function startQuiz() {
    userName = nameInput.value;
    if (userName.trim() === "") {
        alert("이름을 입력해주세요!");
        return;
    }

    startScreen.classList.add('hide');
    resultScreen.classList.add('hide');
    quizContainer.classList.remove('hide');
    
    shuffledQuestions = shuffleArray(questions).slice(0, TOTAL_QUESTIONS);
    currentQuestionIndex = 0;
    score = 0;
    incorrectAnswers = [];
    scoreElement.innerText = score;

    setNextQuestion();
}

// 함수: 다음 문제 설정
function setNextQuestion() {
    resetState();
    if (currentQuestionIndex < TOTAL_QUESTIONS) {
        showQuestion(shuffledQuestions[currentQuestionIndex]);
        updateProgress();
    } else {
        showResults();
        saveResultToFirebase(userName, score, incorrectAnswers);
    }
}

// 함수: 결과 화면 표시
function showResults() {
    quizContainer.classList.add('hide');
    resultScreen.classList.remove('hide');
    finalScoreElement.innerText = score;
    userNameElement.innerText = userName;

    incorrectReviewsContainer.innerHTML = '';
    if (incorrectAnswers.length === 0) {
        incorrectReviewsContainer.innerHTML = '<p>🎉 완벽해요! 틀린 문제가 하나도 없네요!</p>';
    } else {
        incorrectAnswers.forEach(q => {
            const reviewItem = document.createElement('div');
            reviewItem.classList.add('review-item');
            reviewItem.innerHTML = `
                <p class="review-question">Q. ${q.question}</p>
                <p class="review-answer">A. ${q.answer}</p>
                <p class="review-explanation">${q.explanation}</p>
            `;
            incorrectReviewsContainer.appendChild(reviewItem);
        });
    }
}

// 함수: Firebase에 결과 저장
async function saveResultToFirebase(name, finalScore, missedQuestions) {
    try {
        const missedQuestionTexts = missedQuestions.map(q => q.question);
        await db.collection("quizResults").add({
            name: name,
            score: finalScore,
            incorrectQuestions: missedQuestionTexts,
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });
        console.log("결과가 성공적으로 저장되었습니다.");
    } catch (error) {
        console.error("결과 저장 중 오류 발생: ", error);
    }
}

// 함수: 진행 상태 업데이트
function updateProgress() {
    progressText.innerText = `문제 ${currentQuestionIndex + 1} / ${TOTAL_QUESTIONS}`;
    progressBarFull.style.width = `${((currentQuestionIndex + 1) / TOTAL_QUESTIONS) * 100}%`;
}

// 함수: 질문 화면 표시
function showQuestion(questionData) {
    questionElement.innerText = `(제 ${questionData.chapter}장) ${questionData.question}`;
    const shuffledOptions = shuffleArray(questionData.options);
    shuffledOptions.forEach(optionText => {
        const button = document.createElement('button');
        button.innerText = optionText;
        button.classList.add('btn');
        button.addEventListener('click', selectAnswer);
        answerButtonsElement.appendChild(button);
    });
}

// 함수: 상태 초기화
function resetState() {
    nextButton.classList.add('hide');
    explanationBox.classList.add('hide');
    while (answerButtonsElement.firstChild) {
        answerButtonsElement.removeChild(answerButtonsElement.firstChild);
    }
}

// 함수: 답변 선택
function selectAnswer(e) {
    const selectedButton = e.target;
    const correct = selectedButton.innerText === shuffledQuestions[currentQuestionIndex].answer;
    
    if (correct) {
        score++;
        scoreElement.innerText = score;
    } else {
        incorrectAnswers.push(shuffledQuestions[currentQuestionIndex]);
    }

    Array.from(answerButtonsElement.children).forEach(button => {
        if(button.innerText === shuffledQuestions[currentQuestionIndex].answer) {
            setStatusClass(button, true);
        } else if (button === selectedButton) {
            setStatusClass(button, false);
        }
        button.disabled = true;
    });

    explanationText.innerText = shuffledQuestions[currentQuestionIndex].explanation;
    explanationBox.classList.remove('hide');
    nextButton.classList.remove('hide');

    if(currentQuestionIndex === TOTAL_QUESTIONS - 1) {
        nextButton.innerText = '결과 보기';
    } else {
        nextButton.innerText = '다음 문제';
    }
}

// 함수: 버튼 상태 클래스 설정
function setStatusClass(element, correct) {
    clearStatusClass(element);
    if (correct) {
        element.classList.add('correct');
    } else {
        element.classList.add('incorrect');
    }
}

// 함수: 버튼 상태 클래스 제거
function clearStatusClass(element) {
    element.classList.remove('correct');
    element.classList.remove('incorrect');
}

// 이벤트 리스너
startButton.addEventListener('click', startQuiz);
nextButton.addEventListener('click', () => {
    currentQuestionIndex++;
    setNextQuestion();
});
restartButton.addEventListener('click', () => {
    resultScreen.classList.add('hide');
    startScreen.classList.remove('hide');
    nameInput.value = '';
});