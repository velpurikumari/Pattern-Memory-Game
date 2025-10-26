import { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar, Animated, Vibration, Modal, ScrollView, Alert, Platform, Easing } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Audio } from 'expo-av';

export default function App() {
  //const insets = useSafeAreaInsets();
  // Game states
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [pattern, setPattern] = useState([]);
  const [userInput, setUserInput] = useState([]);
  const [gameState, setGameState] = useState('idle');
  const [displayingIndex, setDisplayingIndex] = useState(-1);
  const [message, setMessage] = useState('Choose your mode!');
  const [streak, setStreak] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  
  // New features
  const [gameMode, setGameMode] = useState('colors'); // colors, numbers, symbols, mixed
  const [difficulty, setDifficulty] = useState('normal'); // easy, normal, hard
  const [showMenu, setShowMenu] = useState(true);
  const [dailyChallengeComplete, setDailyChallengeComplete] = useState(false);
  const [dailyChallengeScore, setDailyChallengeScore] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [allTimeStats, setAllTimeStats] = useState({
    gamesPlayed: 0,
    totalScore: 0,
    bestStreak: 0,
  });

  // Sound objects
  const sounds = useRef({});

  // Animation values
  const scaleAnimations = useRef({});

  // Loading animation
  const loadingAnimation = useRef(new Animated.Value(0)).current;

  // Mode configurations
  const modes = {
    colors: {
      name: 'Colors',
      items: ['red', 'green', 'blue', 'yellow'],
      emojis: { red: '🔴', green: '🟢', blue: '🔵', yellow: '🟡' },
      sounds: [261.63, 329.63, 392.00, 523.25], // C, E, G, C (frequencies)
    },
    numbers: {
      name: 'Numbers',
      items: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
      emojis: { '1': '1️⃣', '2': '2️⃣', '3': '3️⃣', '4': '4️⃣', '5': '5️⃣', '6': '6️⃣', '7': '⃣', '8': '8️⃣', '9': '9️⃣' },
      sounds: [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 587.33],
    },
    symbols: {
      name: 'Symbols',
      items: ['star', 'heart', 'diamond', 'circle', 'square', 'triangle'],
      emojis: { star: '⭐', heart: '❤️', diamond: '💎', circle: '🔵', square: '🟦', triangle: '🔺' },
      sounds: [261.63, 329.63, 392.00, 440.00, 493.88, 523.25],
    },
    mixed: {
      name: 'Mixed',
      items: ['red', '2', 'star', 'green', '5', 'heart', 'blue', '8', 'diamond'],
      emojis: { red: '🔴', '2': '2️⃣', star: '⭐', green: '🟢', '5': '5️⃣', heart: '❤️', blue: '🔵', '8': '8️⃣', diamond: '💎' },
      sounds: [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 587.33],
    },
  };

  const difficulties = {
    easy: { displayTime: 1200, gapTime: 400, startLength: 2, pointMultiplier: 1 },
    normal: { displayTime: 800, gapTime: 300, startLength: 3, pointMultiplier: 1.5 },
    hard: { displayTime: 500, gapTime: 200, startLength: 4, pointMultiplier: 2 },
  };

  // Initialize animations for current mode
  useEffect(() => {
    const currentMode = modes[gameMode];
    const newAnimations = {};
    currentMode.items.forEach(item => {
      newAnimations[item] = new Animated.Value(1);
    });
    scaleAnimations.current = newAnimations;
  }, [gameMode]);

  // Load saved data and setup audio
  useEffect(() => {
    const initializeApp = async () => {
      try {
        await setupAudio();
        await loadGameData();
        await checkDailyChallenge();
        // Simulate minimum loading time for better UX
        await new Promise(resolve => setTimeout(resolve, 1500));
      } catch (error) {
        console.log('Error initializing app:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();
  }, []);

  // Loading animation effect
  useEffect(() => {
    if (isLoading) {
      Animated.loop(
        Animated.timing(loadingAnimation, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
          easing: Easing.linear,
        })
      ).start();
    }
  }, [isLoading]);

  const setupAudio = async () => {
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });
    } catch (error) {
      console.log('Audio setup error:', error);
    }
  };

  const loadGameData = async () => {
    try {
      const savedBestScore = await AsyncStorage.getItem('bestScore');
      const savedStats = await AsyncStorage.getItem('allTimeStats');
      
      if (savedBestScore) setBestScore(parseInt(savedBestScore));
      if (savedStats) setAllTimeStats(JSON.parse(savedStats));
    } catch (error) {
      console.log('Error loading data:', error);
    }
  };

  const saveGameData = async (newScore, newStats) => {
    try {
      if (newScore > bestScore) {
        await AsyncStorage.setItem('bestScore', newScore.toString());
        setBestScore(newScore);
      }
      await AsyncStorage.setItem('allTimeStats', JSON.stringify(newStats));
    } catch (error) {
      console.log('Error saving data:', error);
    }
  };

  const checkDailyChallenge = async () => {
    try {
      const today = new Date().toDateString();
      const lastPlayed = await AsyncStorage.getItem('dailyChallengeDate');
      const savedScore = await AsyncStorage.getItem('dailyChallengeScore');
      
      if (lastPlayed === today && savedScore) {
        setDailyChallengeComplete(true);
        setDailyChallengeScore(parseInt(savedScore));
      } else {
        setDailyChallengeComplete(false);
        setDailyChallengeScore(0);
      }
    } catch (error) {
      console.log('Error checking daily challenge:', error);
    }
  };

  const completeDailyChallenge = async (finalScore) => {
    try {
      const today = new Date().toDateString();
      await AsyncStorage.setItem('dailyChallengeDate', today);
      await AsyncStorage.setItem('dailyChallengeScore', finalScore.toString());
      setDailyChallengeComplete(true);
      setDailyChallengeScore(finalScore);
    } catch (error) {
      console.log('Error saving daily challenge:', error);
    }
  };

  // Play sound for item
  const playSound = async (item, type = 'item') => {
    if (!soundEnabled) return;

    try {
      let soundFile;
      
      switch (type) {
        case 'success':
          soundFile = require('./assets/mixkit-alien-technology-button-3118.wav');
          break;
        case 'error':
          soundFile = require('./assets/ui-click-43196.mp3');
          break;
        case 'click':
          soundFile = require('./assets/mouse-click-153941.mp3');
          break;
        default:
          // Default to click sound for item taps
          soundFile = require('./assets/mouse-click-153941.mp3');
          break;
      }

      if (soundFile) {
        const { sound } = await Audio.Sound.createAsync(
          soundFile,
          { shouldPlay: true, volume: 0.5 }
        );

        // Unload sound after playing to free up memory
        sound.setOnPlaybackStatusUpdate((status) => {
          if (status.didJustFinish) {
            sound.unloadAsync();
          }
        });
      }
    } catch (error) {
      console.log('Error playing sound:', error);
    }
  };

  // Generate pattern based on level and difficulty
  const generatePattern = (currentLevel) => {
    const currentMode = modes[gameMode];
    const diffConfig = difficulties[difficulty];
    const patternLength = diffConfig.startLength + currentLevel - 1;
    const newPattern = [];
    
    for (let i = 0; i < patternLength; i++) {
      const randomItem = currentMode.items[Math.floor(Math.random() * currentMode.items.length)];
      newPattern.push(randomItem);
    }
    return newPattern;
  };

  // Start game with selected mode
  const startGame = (isDailyChallenge = false) => {
    if (isDailyChallenge && dailyChallengeComplete) {
      Alert.alert('Already Complete!', `You've completed today's challenge with ${dailyChallengeScore} points!`);
      return;
    }

    setShowMenu(false);
    setLevel(1);
    setScore(0);
    setStreak(0);
    setUserInput([]);
    
    if (isDailyChallenge) {
      // Daily challenge uses hard mode with mixed pattern
      setDifficulty('hard');
      setGameMode('mixed');
    }
    
    startNewRound(1, isDailyChallenge);
  };

  const startNewRound = (currentLevel, isDailyChallenge = false) => {
    const newPattern = generatePattern(currentLevel);
    setPattern(newPattern);
    setUserInput([]);
    setGameState('displaying');
    setMessage(isDailyChallenge ? `Daily Challenge - Level ${currentLevel}` : `Level ${currentLevel} - Watch!`);
    displayPattern(newPattern);
  };

  const displayPattern = async (patternToDisplay) => {
    const diffConfig = difficulties[difficulty];
    const displayTime = Math.max(300, diffConfig.displayTime - level * 30);
    const gapTime = diffConfig.gapTime;

    for (let i = 0; i < patternToDisplay.length; i++) {
      setDisplayingIndex(i);
      const item = patternToDisplay[i];
      
      Vibration.vibrate(50);
      playSound(item);
      await animateItem(item, true);
      await wait(displayTime);
      await animateItem(item, false);
      await wait(gapTime);
    }

    setDisplayingIndex(-1);
    setGameState('input');
    setMessage('Your turn! Repeat the pattern');
  };

  const animateItem = (item, highlight) => {
    return new Promise((resolve) => {
      if (!scaleAnimations.current[item]) {
        resolve();
        return;
      }
      Animated.spring(scaleAnimations.current[item], {
        toValue: highlight ? 1.15 : 1,
        useNativeDriver: true,
        friction: 3,
      }).start(() => resolve());
    });
  };

  const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  const handleItemTap = async (item) => {
    if (gameState !== 'input') return;

    const newUserInput = [...userInput, item];
    setUserInput(newUserInput);

    await animateItem(item, true);
    await playSound(item);  // Play click sound
    Vibration.vibrate(50);
    await wait(150);
    await animateItem(item, false);

    const currentIndex = newUserInput.length - 1;
    if (newUserInput[currentIndex] !== pattern[currentIndex]) {
      handleGameOver();
      return;
    }

    if (newUserInput.length === pattern.length) {
      handleSuccess();
    }
  };

  const handleSuccess = async () => {
    setGameState('success');
    await playSound(null, 'success');
    const diffConfig = difficulties[difficulty];
    const points = Math.floor(level * 10 * diffConfig.pointMultiplier) + streak * 5;
    const newScore = score + points;
    const newStreak = streak + 1;
    
    setScore(newScore);
    setStreak(newStreak);
    setMessage(`🎉 Perfect! +${points} points`);
    
    Vibration.vibrate([0, 100, 100, 100]);

    await wait(1500);
    
    const nextLevel = level + 1;
    setLevel(nextLevel);
    startNewRound(nextLevel);
  };

  const handleGameOver = async () => {
    setGameState('gameover');
    await playSound(null, 'error');
    setMessage(`💥 Wrong! Final Score: ${score}`);
    Vibration.vibrate([0, 200, 100, 200]);

    // Update stats
    const newStats = {
      gamesPlayed: allTimeStats.gamesPlayed + 1,
      totalScore: allTimeStats.totalScore + score,
      bestStreak: Math.max(allTimeStats.bestStreak, streak),
    };
    setAllTimeStats(newStats);
    await saveGameData(score, newStats);

    // Check if daily challenge (hard mode + mixed)
    const isDailyChallenge = difficulty === 'hard' && gameMode === 'mixed';
    if (isDailyChallenge && !dailyChallengeComplete) {
      await completeDailyChallenge(score);
    }
  };

  const returnToMenu = () => {
    setShowMenu(true);
    setGameState('idle');
    setMessage('Choose your mode!');
  };

  const currentMode = modes[gameMode];
  const getItemsToDisplay = () => {
    if (gameMode === 'numbers') return currentMode.items.slice(0, 9);
    if (gameMode === 'symbols') return currentMode.items.slice(0, 6);
    if (gameMode === 'mixed') return currentMode.items.slice(0, 9);
    return currentMode.items;
  };

  const renderGameButton = (item) => {
    const isDisplaying = gameState === 'displaying' && pattern[displayingIndex] === item;
    const isActive = gameState === 'input';
    
    const buttonStyle = [
      styles.gameButton,
      getButtonColor(item),
      isDisplaying && styles.activeButton,
      !isActive && gameState !== 'displaying' && styles.disabledButton
    ];

    const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

    return (
      <AnimatedTouchable
        key={item}
        style={[
          buttonStyle,
          scaleAnimations.current[item] && {
            transform: [{ scale: scaleAnimations.current[item] }]
          }
        ]}
        onPress={() => handleItemTap(item)}
        activeOpacity={0.8}
        disabled={gameState !== 'input'}
      >
        <Text style={styles.buttonEmoji}>{currentMode.emojis[item]}</Text>
      </AnimatedTouchable>
    );
  };

  const getButtonColor = (item) => {
    if (gameMode === 'colors' || item === 'red' || item === 'green' || item === 'blue' || item === 'yellow') {
      return { backgroundColor: item };
    }
    return { backgroundColor: '#2a2a3e' };
  };

  if (showMenu) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />
        <ScrollView>
          <View style={styles.menuContainer}>
            <Text style={styles.menuTitle}>🧠 Pattern Memory</Text>
            <Text style={styles.menuSubtitle}>Train Your Brain!</Text>

            {/* Daily Challenge */}
            <View style={styles.dailyChallengeCard}>
              <Text style={styles.sectionTitle}>🏆 Daily Challenge</Text>
              {dailyChallengeComplete ? (
                <View>
                  <Text style={styles.completedText}>✅ Completed Today!</Text>
                  <Text style={styles.scoreText}>Score: {dailyChallengeScore}</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.dailyChallengeButton}
                  onPress={() => startGame(true)}
                >
                  <Text style={styles.dailyChallengeButtonText}>Start Challenge</Text>
                  <Text style={styles.challengeInfo}>Hard Mode • Mixed Pattern</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Game Mode Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>🎮 Game Mode</Text>
              <View style={styles.optionsGrid}>
                {Object.keys(modes).map(mode => (
                  <TouchableOpacity
                    key={mode}
                    style={[styles.optionButton, gameMode === mode && styles.selectedOption]}
                    onPress={() => setGameMode(mode)}
                  >
                    <Text style={styles.optionText}>{modes[mode].name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Difficulty Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>⚡ Difficulty</Text>
              <View style={styles.optionsGrid}>
                {Object.keys(difficulties).map(diff => (
                  <TouchableOpacity
                    key={diff}
                    style={[styles.optionButton, difficulty === diff && styles.selectedOption]}
                    onPress={() => setDifficulty(diff)}
                  >
                    <Text style={styles.optionText}>
                      {diff.charAt(0).toUpperCase() + diff.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Sound Toggle */}
            <TouchableOpacity
              style={styles.toggleButton}
              onPress={async () => {
                await playSound(null, 'click');
                setSoundEnabled(!soundEnabled);
              }}
            >
              <Text style={styles.toggleText}>
                {soundEnabled ? '🔊' : '🔇'} Sound: {soundEnabled ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>

            {/* Stats */}
            <View style={styles.statsCard}>
              <Text style={styles.sectionTitle}>📊 Your Stats</Text>
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{bestScore}</Text>
                  <Text style={styles.statLabel}>Best Score</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{allTimeStats.gamesPlayed}</Text>
                  <Text style={styles.statLabel}>Games Played</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{allTimeStats.bestStreak}</Text>
                  <Text style={styles.statLabel}>Best Streak</Text>
                </View>
              </View>
            </View>

            {/* Start Button */}
            <TouchableOpacity
              style={styles.startGameButton}
              onPress={async () => {
                await playSound(null, 'click');
                startGame(false);
              }}
            >
              <Text style={styles.startGameButtonText}>▶️ START GAME</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />
      
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={async () => {
          await playSound(null, 'click');
          returnToMenu();
        }}>
          <Text style={styles.backButtonText}>← Menu</Text>
        </TouchableOpacity>
        <Text style={styles.title}>🧠 {currentMode.name}</Text>
        <View style={styles.statsRowInline}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Level</Text>
            <Text style={styles.statValue}>{level}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Score</Text>
            <Text style={styles.statValue}>{score}</Text>
          </View>
        </View>
        {streak > 0 && (
          <Text style={styles.streakText}>🔥 {streak}</Text>
        )}
      </View>

      <View style={styles.messageContainer}>
        <Text style={styles.messageText}>{message}</Text>
        {gameState === 'displaying' && (
          <Text style={styles.patternText}>
            {pattern.slice(0, displayingIndex + 1).map(c => currentMode.emojis[c]).join(' ')}
          </Text>
        )}
        {gameState === 'input' && userInput.length > 0 && (
          <Text style={styles.patternText}>
            {userInput.map(c => currentMode.emojis[c]).join(' ')}
          </Text>
        )}
      </View>

      <View style={styles.gameBoard}>
        <View style={styles.buttonGrid}>
          {getItemsToDisplay().map(item => renderGameButton(item))}
        </View>
      </View>

      <View style={styles.controlContainer}>
        {gameState === 'gameover' && (
          <View style={styles.gameOverContainer}>
            <TouchableOpacity style={styles.restartButton} onPress={() => startGame(false)}>
              <Text style={styles.restartButtonText}>🔄 Play Again</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.menuButton} onPress={returnToMenu}>
              <Text style={styles.menuButtonText}>Menu</Text>
            </TouchableOpacity>
          </View>
        )}

        {gameState === 'input' && (
          <View style={styles.progressContainer}>
            <Text style={styles.progressText}>
              {userInput.length} / {pattern.length}
            </Text>
            <View style={styles.progressBar}>
              <View 
                style={[styles.progressFill, { width: `${(userInput.length / pattern.length) * 100}%` }]} 
              />
            </View>
          </View>
        )}
      </View>

      {/* Loading Screen */}
      {isLoading && (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingTitle}>Pattern Identifier</Text>
          <View style={styles.loadingContent}>
            <View style={styles.loadingIconContainer}>
              <Text style={styles.loadingIcon}>🧠</Text>
              <Animated.View
                style={[
                  styles.loadingRing,
                  {
                    transform: [{
                      rotate: loadingAnimation.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', '360deg']
                      })
                    }]
                  }
                ]}
              />
            </View>
            <Text style={styles.loadingText}>Loading...</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}


const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#0b132b', // deep navy gradient base
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0, // 🧩 FIX: Prevent top overlap on Android
  },

  // 🧩 FIX: safer scroll/padding for small devices
  menuContainer: { 
    flexGrow: 1,
    paddingHorizontal: 20, 
    paddingTop: 13,
    paddingBottom: 20, // extra bottom space for gesture nav
  },

  menuTitle: { 
    fontSize: 38, 
    fontWeight: '900', 
    color: '#f9d923', 
    textAlign: 'center', 
    marginTop: 20, // 🧩 FIX: smaller margin for small screens
    textShadowColor: '#ff7f50',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 8,
  },

  menuSubtitle: { 
    fontSize: 16, 
    color: '#d6e0f0', 
    textAlign: 'center', 
    marginVertical: 20, // combine top+bottom
    opacity: 0.8,
  },

  dailyChallengeCard: { 
    backgroundColor: '#1f4068', 
    padding: 20, 
    borderRadius: 20, 
    marginBottom: 20, 
    borderWidth: 2, 
    borderColor: '#00d4ff',
    shadowColor: '#00d4ff',
    shadowOpacity: 0.6,
    shadowRadius: 10,
    marginHorizontal: 5, // 🧩 FIX: add slight side margin for smaller screens
  },

  sectionTitle: { 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: '#f9d923', 
    marginBottom: 15,
  },

  completedText: { 
    fontSize: 18, 
    color: '#4cd964', 
    textAlign: 'center', 
    marginBottom: 10,
  },

  scoreText: { 
    fontSize: 26, 
    color: '#f72585', 
    textAlign: 'center', 
    fontWeight: '900',
  },

  dailyChallengeButton: { 
    backgroundColor: '#ff7f50', 
    paddingVertical: 15, 
    paddingHorizontal: 20, 
    borderRadius: 12, 
    alignItems: 'center',
    shadowColor: '#ff7f50',
    shadowOpacity: 0.8,
    shadowRadius: 10,
    marginBottom: 15, // 🧩 adds breathing space
  },

  dailyChallengeButtonText: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    color: '#fff', 
  },

  challengeInfo: { fontSize: 13, color: '#eee', marginTop: 5, textAlign: 'center' },

  section: { 
    backgroundColor: '#162447', 
    padding: 20, 
    borderRadius: 15, 
    marginBottom: 20,
  },

  optionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },

  optionButton: { 
    backgroundColor: '#1b1b2f', 
    padding: 18, 
    borderRadius: 12, 
    flex: 1, 
    minWidth: '45%', 
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#00d4ff',
  },

  selectedOption: { 
    backgroundColor: '#4cd964', 
    borderWidth: 2, 
    borderColor: '#fff',
    transform: [{ scale: 1.05 }],
  },

  optionText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  toggleButton: { 
    backgroundColor: '#533483', 
    padding: 15, 
    borderRadius: 10, 
    marginBottom: 20, 
    alignItems: 'center',
  },

  toggleText: { color: '#fff', fontSize: 16, fontWeight: '600' },

  statsCard: { 
    backgroundColor: '#1f4068', 
    padding: 20, 
    borderRadius: 15, 
    marginBottom: 20,
  },

  statsRow: { flexDirection: 'row', justifyContent: 'space-around', flexWrap: 'wrap' }, // 🧩 wrap helps small screens

  statItem: { alignItems: 'center', marginVertical: 5 },

  statValue: { 
    fontSize: 28, 
    fontWeight: '900', 
    color: '#00d4ff',
    textShadowColor: '#00d4ff',
    textShadowRadius: 5,
  },

  statLabel: { fontSize: 13, color: '#d6e0f0', marginTop: 5 },

  startGameButton: { 
    backgroundColor: '#f72585', 
    paddingVertical: 18, 
    paddingHorizontal: 25,
    borderRadius: 15, 
    alignItems: 'center', 
    marginVertical: 20, // 🧩 flexible margin
    shadowColor: '#f72585',
    shadowOpacity: 0.7,
    shadowRadius: 8,
  },

  startGameButtonText: { 
    color: '#fff', 
    fontSize: 22, 
    fontWeight: 'bold', 
    letterSpacing: 1,
  },

  header: { 
    backgroundColor: '#1f4068', 
    padding: 15, 
    borderBottomWidth: 2, 
    borderBottomColor: '#00d4ff',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 50, // 🧩 add space for notch
  },

  backButton: { position: 'absolute', left: 15, top: Platform.OS === 'android' ? 20 : 40, zIndex: 10 },
  backButtonText: { color: '#00d4ff', fontSize: 16 },

  title: { 
    fontSize: 24, 
    fontWeight: '900', 
    color: '#fff', 
    textAlign: 'center', 
    marginBottom: 10,
    textShadowColor: '#00d4ff',
    textShadowRadius: 4,
  },

  statsRowInline: { flexDirection: 'row', justifyContent: 'center', gap: 15, flexWrap: 'wrap' }, // 🧩 wrap for smaller devices

  statBox: { 
    alignItems: 'center', 
    backgroundColor: '#533483', 
    padding: 10, 
    borderRadius: 8, 
    minWidth: 70,
    borderWidth: 1,
    borderColor: '#00d4ff',
    marginBottom: 10, // 🧩 fix clipping on small screens
  },

  streakText: { 
    fontSize: 16, 
    color: '#ff7f50', 
    textAlign: 'center', 
    marginTop: 5, 
    fontWeight: 'bold' 
  },

  messageContainer: { padding: 10, alignItems: 'center', minHeight: 40 },

  messageText: { 
    fontSize: 18, 
    fontWeight: '700', 
    color: '#f9d923', 
    textAlign: 'center',
  },

  patternText: { fontSize: 30, marginTop: 10, color: '#fff', fontWeight: 'bold' },

  gameBoard: { 
    flex: 1, 
    justifyContent: 'center', 
    padding: 3,
    paddingBottom: 30, // 🧩 bottom safe padding
  },

  buttonGrid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'center', 
    gap: 10,
  },

  gameButton: { 
    width: 100, 
    height: 100, 
    borderRadius: 20, 
    justifyContent: 'center', 
    alignItems: 'center', 
    elevation: 8, 
    backgroundColor: '#00d4ff',
    shadowColor: '#00d4ff',
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },

  activeButton: { 
    elevation: 12, 
    backgroundColor: '#f72585',
    shadowColor: '#f72585',
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },

  disabledButton: { opacity: 0.4 },

  buttonEmoji: { fontSize: 40 },

  controlContainer: { 
    padding: 20, 
    alignItems: 'center', 
    paddingBottom: 40, // 🧩 extra room for bottom nav gesture
  },

  gameOverContainer: { 
    flexDirection: 'row', 
    gap: 15, 
    flexWrap: 'wrap', // 🧩 ensures buttons wrap instead of clipping
    justifyContent: 'center',
  },

  restartButton: { 
    backgroundColor: '#4cd964', 
    paddingVertical: 15, 
    paddingHorizontal: 30, 
    borderRadius: 25, 
    flexGrow: 1, // 🧩 adjusts width automatically
    shadowColor: '#4cd964',
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },

  restartButtonText: { 
    color: '#000', 
    fontSize: 18, 
    fontWeight: 'bold', 
    textAlign: 'center' 
  },

  menuButton: { 
    backgroundColor: '#533483', 
    paddingVertical: 15, 
    paddingHorizontal: 30, 
    borderRadius: 25,
    shadowColor: '#00d4ff',
    shadowOpacity: 0.7,
    shadowRadius: 8,
  },

  menuButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },

  progressContainer: { width: '100%', alignItems: 'center' },

  progressText: { color: '#eee', fontSize: 16, marginBottom: 10 },

  progressBar: { 
    width: '80%', 
    height: 8, 
    backgroundColor: '#1b1b2f', 
    borderRadius: 4, 
    overflow: 'hidden',
  },

  progressFill: { height: '100%', backgroundColor: '#00d4ff' },

  // Loading styles
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  loadingContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  loadingTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#f9d923',
    textAlign: 'center',
    marginBottom: 30,
    textShadowColor: '#ff7f50',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 8,
  },
  
  loadingIconContainer: {
    width: 100,
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  
  loadingIcon: {
    fontSize: 50,
    marginBottom: 20,
  },
  
  loadingRing: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: '#00d4ff',
    borderTopColor: 'transparent',
  },
  
  loadingText: {
    color: '#d6e0f0',
    fontSize: 18,
    fontWeight: '600',
    opacity: 0.8,
  },
});


