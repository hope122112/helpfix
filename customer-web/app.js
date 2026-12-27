const startButton = document.querySelector('#start-button');
const shareButton = document.querySelector('#share-button');
const nameInput = document.querySelector('#display-name');
const nameLabel = document.querySelector('label[for="display-name"]');
const statusLine = document.querySelector('#status');
const meetingNode = document.querySelector('#meeting');
const mobileNote = document.querySelector('#mobile-note');

const isAndroid = /Android/i.test(navigator.userAgent);
const canShareScreen = Boolean(navigator.mediaDevices?.getDisplayMedia);
let meetingApi;

if (isAndroid && !canShareScreen) {
  startButton.hidden = true;
  nameLabel.hidden = true;
  nameInput.hidden = true;
  statusLine.hidden = true;
  mobileNote.hidden = false;
} else if (!canShareScreen) {
  startButton.disabled = true;
  statusLine.textContent = 'This browser does not support screen sharing. Open this page in a current desktop browser.';
}

function makeRoomId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return `helpfix-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

async function getToken(room, name) {
  const response = await fetch('/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ room, name }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'Could not prepare the support room.');
  }
  return response.json();
}

function loadJaasApi(appId) {
  return new Promise((resolve, reject) => {
    if (window.JitsiMeetExternalAPI) return resolve();
    const script = document.createElement('script');
    script.src = `https://8x8.vc/${encodeURIComponent(appId)}/external_api.js`;
    script.onload = resolve;
    script.onerror = () => reject(new Error('Could not load the meeting service.'));
    document.head.append(script);
  });
}

async function startMeeting() {
  if (!canShareScreen) return;
  startButton.disabled = true;
  statusLine.textContent = 'Preparing a private support room…';
  try {
    const params = new URLSearchParams(location.search);
    const room = params.get('room') || makeRoomId();
    const name = nameInput.value.trim() || 'Customer';
    const { appId, token } = await getToken(room, name);
    await loadJaasApi(appId);
    const invite = new URL(location.href);
    invite.searchParams.set('room', room);
    history.replaceState(null, '', invite);
    meetingApi = new window.JitsiMeetExternalAPI('8x8.vc', {
      roomName: `${appId}/${room}`,
      jwt: token,
      parentNode: meetingNode,
      configOverwrite: {
        prejoinPageEnabled: false,
        disableDeepLinking: true,
        startWithAudioMuted: true,
        startWithVideoMuted: true,
        toolbarButtons: ['desktop', 'hangup'],
      },
      userInfo: { displayName: name },
    });
    meetingApi.addListener('videoConferenceJoined', () => {
      statusLine.textContent = 'Room ready. Choose Share screen in the meeting, then send the invite link to your technician.';
      shareButton.hidden = false;
    });
    meetingApi.addListener('readyToClose', () => {
      meetingNode.replaceChildren();
      shareButton.hidden = true;
      statusLine.textContent = 'The support room has ended.';
      startButton.disabled = false;
      meetingApi = undefined;
    });
  } catch (error) {
    statusLine.textContent = error instanceof Error ? error.message : 'Could not start support.';
    startButton.disabled = false;
  }
}

async function shareInvite() {
  const data = {
    title: 'HelpFix screen support',
    text: 'Join my view-only screen support room.',
    url: location.href,
  };
  try {
    if (navigator.share) {
      await navigator.share(data);
    } else {
      await navigator.clipboard.writeText(location.href);
      statusLine.textContent = 'Invite link copied. Send it only to the technician you contacted.';
    }
  } catch (error) {
    if (error?.name !== 'AbortError') {
      statusLine.textContent = 'Could not share the invite link. Copy the address from your browser.';
    }
  }
}

startButton.addEventListener('click', startMeeting);
shareButton.addEventListener('click', shareInvite);
window.addEventListener('pagehide', () => meetingApi?.dispose());
