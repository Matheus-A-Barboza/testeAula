// O evento DOMContentLoaded garante que o script só rode após o HTML estar completamente carregado.
document.addEventListener('DOMContentLoaded', () => {
    
    // --- ESTADO GLOBAL ---
    let balance = 100;
    const balanceEl = document.getElementById('balance');

    const updateBalance = (amount) => {
        balance = amount;
        balanceEl.textContent = balance.toFixed(2).replace('.', ',');
    };

    // --- NAVEGAÇÃO ---
    const lobbyView = document.getElementById('game-lobby');
    const gameViews = document.querySelectorAll('.game-view');
    const gameCards = document.querySelectorAll('.game-card');
    const backButtons = document.querySelectorAll('.back-to-lobby');

    const showView = (viewId) => {
        lobbyView.style.display = 'none';
        gameViews.forEach(v => v.style.display = 'none');
        document.getElementById(viewId).style.display = 'block';
    };

    gameCards.forEach(card => {
        card.addEventListener('click', () => {
            const gameName = card.dataset.game;
            showView(`${gameName}-game`);
        });
    });

    backButtons.forEach(button => {
        button.addEventListener('click', () => {
            lobbyView.style.display = 'block';
            gameViews.forEach(v => v.style.display = 'none');
        });
    });

    // --- LÓGICA DA ROLETA ---
    (() => {
        const betAmountEl = document.getElementById('roulette-bet');
        const spinButton = document.getElementById('roulette-spin-button');
        const messageArea = document.getElementById('roulette-message');
        const wheel = document.getElementById('roulette-wheel');
        const wheelResultEl = document.getElementById('wheel-result');
        const choiceButtons = document.querySelectorAll('#roulette-game .bet-choices .bet-btn');
        let currentChoice = null;
        let isSpinning = false;

        choiceButtons.forEach(button => {
            button.addEventListener('click', () => {
                if (isSpinning) return;
                choiceButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
                currentChoice = button.dataset.choice;
            });
        });

        spinButton.addEventListener('click', () => {
            if (isSpinning) return;
            const betAmount = parseInt(betAmountEl.value);

            if (!currentChoice) { messageArea.textContent = 'Escolha uma cor!'; return; }
            if (isNaN(betAmount) || betAmount <= 0) { messageArea.textContent = 'Aposta inválida!'; return; }
            if (betAmount > balance) { messageArea.textContent = 'Saldo insuficiente!'; return; }

            isSpinning = true;
            spinButton.disabled = true;
            choiceButtons.forEach(b => b.disabled = true);
            
            updateBalance(balance - betAmount);
            messageArea.textContent = 'Girando...';
            wheel.classList.add('spinning');
            wheelResultEl.textContent = '?';

            setTimeout(() => {
                const randomNumber = Math.floor(Math.random() * 37);
                let winningColor = (randomNumber === 0) ? 'green' : (randomNumber <= 18) ? 'red' : 'black';

                wheel.classList.remove('spinning');
                wheelResultEl.textContent = randomNumber;
                wheel.style.backgroundColor = getComputedStyle(document.documentElement).getPropertyValue(`--classic-${winningColor}`);

                if (currentChoice === winningColor) {
                    const payout = betAmount * (winningColor === 'green' ? 14 : 2);
                    messageArea.textContent = `GANHOU! +R$ ${payout.toFixed(2)}`;
                    updateBalance(balance + payout);
                } else {
                    messageArea.textContent = `Perdeu. O resultado foi ${randomNumber} ${winningColor}.`;
                }

                currentChoice = null;
                choiceButtons.forEach(btn => { btn.classList.remove('active'); btn.disabled = false; });
                spinButton.disabled = false;
                isSpinning = false;
            }, 4000);
        });
    })();

    // --- LÓGICA DOS SLOTS (REUTILIZÁVEL) ---
    const initializeSlotGame = (gameName, symbols) => {
        const gridCells = document.querySelectorAll(`#${gameName}-grid .slot-cell`);
        const spinButton = document.getElementById(`${gameName}-spin-button`);
        const betAmountEl = document.getElementById(`${gameName}-bet`);
        const messageArea = document.getElementById(`${gameName}-message`);
        let isSpinning = false;

        const getRandomSymbol = () => symbols[Math.floor(Math.random() * symbols.length)];

        spinButton.addEventListener('click', () => {
            if (isSpinning) return;
            const betAmount = parseInt(betAmountEl.value);

            if (isNaN(betAmount) || betAmount <= 0) { messageArea.textContent = 'Aposta inválida!'; return; }
            if (betAmount > balance) { messageArea.textContent = 'Saldo insuficiente!'; return; }

            isSpinning = true;
            spinButton.disabled = true;
            updateBalance(balance - betAmount);
            messageArea.textContent = 'Girando...';
            gridCells.forEach(cell => cell.classList.add('reeling'));

            setTimeout(() => {
                const finalGrid = Array.from({ length: 9 }, () => getRandomSymbol());
                gridCells.forEach((cell, i) => {
                    cell.textContent = finalGrid[i].icon;
                    cell.classList.remove('reeling');
                });
                
                let totalPayout = 0;
                const winningLines = [ [0,1,2], [3,4,5], [6,7,8], [0,3,6], [1,4,7], [2,5,8], [0,4,8], [2,4,6] ];
                
                winningLines.forEach(line => {
                    const [a, b, c] = line;
                    if (finalGrid[a].icon === finalGrid[b].icon && finalGrid[b].icon === finalGrid[c].icon) {
                        totalPayout += betAmount * finalGrid[a].multiplier;
                    }
                });

                if (totalPayout > 0) {
                    messageArea.textContent = `VITÓRIA! Você ganhou R$ ${totalPayout.toFixed(2)}!`;
                    updateBalance(balance + totalPayout);
                } else {
                    messageArea.textContent = 'Não foi dessa vez. Tente de novo!';
                }
                
                spinButton.disabled = false;
                isSpinning = false;
            }, 2000);
        });
    };
    
    const tigerSymbols = [ { icon: '💰', multiplier: 2 }, { icon: '💎', multiplier: 5 }, { icon: '🐅', multiplier: 10 } ];
    const rabbitSymbols = [ { icon: '🥕', multiplier: 2 }, { icon: '💎', multiplier: 5 }, { icon: '🐇', multiplier: 10 } ];
    initializeSlotGame('tiger', tigerSymbols);
    initializeSlotGame('rabbit', rabbitSymbols);

    // --- LÓGICA DO JOGO CRASH ---
    (() => {
        const betAmountEl = document.getElementById('crash-bet');
        const betButton = document.getElementById('crash-bet-button');
        const cashoutButton = document.getElementById('crash-cashout-button');
        const messageArea = document.getElementById('crash-message');
        const multiplierEl = document.getElementById('crash-multiplier');
        const screenEl = document.getElementById('crash-screen');
        const betSetupEl = document.getElementById('crash-bet-setup');
        const cashoutSetupEl = document.getElementById('crash-cashout-setup');
        
        let gameState = 'waiting'; // waiting, running, crashed, won
        let currentBet = 0;
        let multiplier = 1.00;
        let crashPoint = 0;
        let riseInterval = null;

        const resetGame = () => {
            gameState = 'waiting';
            multiplier = 1.00;
            multiplierEl.textContent = `${multiplier.toFixed(2)}x`;
            betSetupEl.style.display = 'block';
            cashoutSetupEl.style.display = 'none';
            betButton.disabled = false;
            screenEl.classList.remove('running', 'crashed', 'won');
            messageArea.textContent = 'Faça sua aposta para a próxima decolagem!';
        };

        const generateCrashPoint = () => {
            // Gera um número aleatório com maior chance de ser baixo
            const r = Math.random();
            // 95% de chance de crashar entre 1.00 e 10.00
            if (r < 0.95) {
                return 1 + Math.random() * 9;
            }
            // 5% de chance de um multiplicador alto
            return 10 + Math.random() * 40;
        };

        const startGame = () => {
            gameState = 'running';
            crashPoint = generateCrashPoint();
            multiplier = 1.00;
            
            messageArea.textContent = 'Decolando... Retire antes que exploda!';
            betSetupEl.style.display = 'none';
            cashoutSetupEl.style.display = 'block';
            screenEl.classList.add('running');

            riseInterval = setInterval(() => {
                // A aceleração acontece aqui
                const increment = 0.01 + (multiplier / 500);
                multiplier += increment;
                multiplierEl.textContent = `${multiplier.toFixed(2)}x`;

                if (multiplier >= crashPoint) {
                    crashGame();
                }
            }, 50); // Atualiza 20x por segundo
        };

        const crashGame = () => {
            clearInterval(riseInterval);
            gameState = 'crashed';
            screenEl.classList.remove('running');
            screenEl.classList.add('crashed');
            messageArea.textContent = `EXPLODIU em ${crashPoint.toFixed(2)}x! Você perdeu R$ ${currentBet.toFixed(2)}.`;
            multiplierEl.textContent = `${crashPoint.toFixed(2)}x`;
            cashoutSetupEl.style.display = 'none';

            setTimeout(resetGame, 3000); // Reseta o jogo após 3 segundos
        };

        betButton.addEventListener('click', () => {
            const betAmount = parseInt(betAmountEl.value);
            if (isNaN(betAmount) || betAmount <= 0) { messageArea.textContent = 'Aposta inválida!'; return; }
            if (betAmount > balance) { messageArea.textContent = 'Saldo insuficiente!'; return; }

            currentBet = betAmount;
            updateBalance(balance - currentBet);
            betButton.disabled = true;
            messageArea.textContent = `Aposta de R$ ${currentBet.toFixed(2)} confirmada! Aguardando decolagem...`;

            setTimeout(startGame, 3000); // Inicia o jogo após 3 segundos
        });

        cashoutButton.addEventListener('click', () => {
            if (gameState !== 'running') return;
            
            clearInterval(riseInterval);
            const winnings = currentBet * multiplier;
            updateBalance(balance + winnings);

            gameState = 'won';
            screenEl.classList.remove('running');
            screenEl.classList.add('won');
            messageArea.textContent = `Você retirou R$ ${winnings.toFixed(2)} com ${multiplier.toFixed(2)}x!`;
            cashoutSetupEl.style.display = 'none';

            // O jogo continua até explodir para os outros (simulado)
            riseInterval = setInterval(() => {
                const increment = 0.01 + (multiplier / 500);
                multiplier += increment;
                if (multiplier >= crashPoint) {
                    clearInterval(riseInterval);
                    multiplierEl.textContent = `${crashPoint.toFixed(2)}x`;
                    setTimeout(resetGame, 3000);
                }
            }, 50);
        });

    })();

    // --- INICIALIZAÇÃO ---
    updateBalance(100); // Saldo inicial
});