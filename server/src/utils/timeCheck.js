/**
 * Utility for Indian Standard Time (IST - UTC+5:30) validation.
 * Requirement: Audio uploads only permitted between 2:00 PM and 7:00 PM IST (14:00 - 19:00 IST).
 */

function getISTDate() {
  const now = new Date();
  // IST is UTC + 5 hours 30 minutes
  const utcTime = now.getTime() + now.getTimezoneOffset() * 60000;
  const istOffset = 5.5 * 60 * 60000;
  return new Date(utcTime + istOffset);
}

function checkAudioUploadTimeWindow(bypassHeader = false) {
  const istDate = getISTDate();
  const hours = istDate.getHours();
  const minutes = istDate.getMinutes();
  const seconds = istDate.getSeconds();

  // 2:00 PM = 14:00, 7:00 PM = 19:00
  const START_HOUR = 14;
  const END_HOUR = 19;

  // Check if within [14:00:00, 18:59:59]
  const isWithinWindow = (hours >= START_HOUR && hours < END_HOUR);

  // Format nice IST string
  const timeStringIST = istDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const dateStringIST = istDate.toLocaleDateString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  // Calculate countdowns
  let nextWindowMessage = '';
  let secondsRemainingInWindow = 0;
  let secondsUntilNextWindow = 0;

  const currentSecondsOfDay = hours * 3600 + minutes * 60 + seconds;
  const startSecondsOfDay = START_HOUR * 3600;
  const endSecondsOfDay = END_HOUR * 3600;

  if (isWithinWindow) {
    secondsRemainingInWindow = endSecondsOfDay - currentSecondsOfDay;
    nextWindowMessage = `Upload window is currently OPEN. Closes at 7:00 PM IST (in ${Math.floor(secondsRemainingInWindow / 60)} minutes).`;
  } else {
    if (currentSecondsOfDay < startSecondsOfDay) {
      secondsUntilNextWindow = startSecondsOfDay - currentSecondsOfDay;
    } else {
      // After 7 PM, next window is tomorrow at 2 PM (86400 seconds in a day)
      secondsUntilNextWindow = (86400 - currentSecondsOfDay) + startSecondsOfDay;
    }
    const hoursWait = Math.floor(secondsUntilNextWindow / 3600);
    const minsWait = Math.floor((secondsUntilNextWindow % 3600) / 60);
    nextWindowMessage = `Upload window is currently CLOSED. Audio uploads are only allowed between 2:00 PM and 7:00 PM IST. Next window opens in ${hoursWait}h ${minsWait}m.`;
  }

  const isAllowed = isWithinWindow || (bypassHeader === true || bypassHeader === 'true');

  return {
    isAllowed,
    isWithinWindow,
    bypassed: isAllowed && !isWithinWindow,
    currentIST: `${timeStringIST} IST`,
    currentISTFull: `${dateStringIST}, ${timeStringIST} IST`,
    windowStart: '2:00 PM IST (14:00)',
    windowEnd: '7:00 PM IST (19:00)',
    secondsRemainingInWindow,
    secondsUntilNextWindow,
    message: nextWindowMessage,
  };
}

module.exports = {
  getISTDate,
  checkAudioUploadTimeWindow,
};
