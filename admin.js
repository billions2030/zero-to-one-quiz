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
const totalParticipantsEl = document.getElementById('total-participants');
const averageScoreEl = document.getElementById('average-score');
const scoreChartCanvas = document.getElementById('score-distribution-chart');
const missedQuestionsTbody = document.querySelector('#most-missed-questions tbody');
const reloadButton = document.getElementById('reload-btn');

let scoreChart = null;

// 함수: Firebase에서 데이터를 가져와 분석
async function fetchAndAnalyzeData() {
    try {
        const snapshot = await db.collection("quizResults").orderBy("timestamp", "desc").get();
        const results = snapshot.docs.map(doc => doc.data());

        if (results.length === 0) {
            totalParticipantsEl.textContent = 0;
            averageScoreEl.textContent = 'N/A';
            missedQuestionsTbody.innerHTML = '<tr><td colspan="3">아직 제출된 퀴즈 결과가 없습니다.</td></tr>';
            return;
        }

        // --- 데이터 분석 ---
        // 1. 총 참가자 수
        const totalParticipants = results.length;

        // 2. 평균 점수
        const totalScore = results.reduce((sum, result) => sum + result.score, 0);
        const averageScore = (totalScore / totalParticipants).toFixed(1);

        // 3. 점수 분포도
        const scoreCounts = Array(11).fill(0); // 0점부터 10점까지
        results.forEach(result => {
            if (result.score >= 0 && result.score <= 10) {
                scoreCounts[result.score]++;
            }
        });

        // 4. 가장 많이 틀린 문제
        const missedCounts = {};
        results.forEach(result => {
            if (result.incorrectQuestions && Array.isArray(result.incorrectQuestions)) {
                result.incorrectQuestions.forEach(questionText => {
                    missedCounts[questionText] = (missedCounts[questionText] || 0) + 1;
                });
            }
        });

        const sortedMissed = Object.entries(missedCounts)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5);

        // --- 분석 결과 표시 ---
        displayStats(totalParticipants, averageScore, scoreCounts, sortedMissed);

    } catch (error) {
        console.error("데이터를 불러오는 중 오류 발생:", error);
        alert("데이터를 불러오는 데 실패했습니다.");
    }
}

// 함수: 분석 결과를 화면에 표시
function displayStats(total, avg, scoreDistribution, missed) {
    totalParticipantsEl.textContent = total;
    averageScoreEl.textContent = avg;

    // 점수 분포도 차트 그리기
    const chartLabels = Array.from({ length: 11 }, (_, i) => `${i}점`);
    if(scoreChart) {
        scoreChart.destroy();
    }
    scoreChart = new Chart(scoreChartCanvas, {
        type: 'bar',
        data: {
            labels: chartLabels,
            datasets: [{
                label: '참가자 수',
                data: scoreDistribution,
                backgroundColor: 'rgba(54, 162, 235, 0.6)',
                borderColor: 'rgba(54, 162, 235, 1)',
                borderWidth: 1
            }]
        },
        options: {
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });

    // 가장 많이 틀린 문제 테이블 채우기
    missedQuestionsTbody.innerHTML = '';
    if