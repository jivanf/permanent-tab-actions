import { PermanentTabs } from './permanent-tabs';

const permanentTabs = new PermanentTabs(browser);
const ready = permanentTabs.initialize().catch((error) => {
    console.error('Permanent Tab Actions could not initialize:', error);
    throw error;
});

const noteStartupActivity = () => permanentTabs.noteStartupActivity();

function startReconciliation(): void {
    permanentTabs.beginStartup();
    browser.tabs.onCreated.addListener(noteStartupActivity);
    browser.windows.onCreated.addListener(noteStartupActivity);
    void ready
        .then(() =>
            permanentTabs.startStartupReconciliation(() => {
                browser.tabs.onCreated.removeListener(noteStartupActivity);
                browser.windows.onCreated.removeListener(noteStartupActivity);
            }),
        )
        .catch((error) => {
            permanentTabs.cancelStartup();
            browser.tabs.onCreated.removeListener(noteStartupActivity);
            browser.windows.onCreated.removeListener(noteStartupActivity);
            console.error(error);
        });
}

browser.tabs.onUpdated.addListener(
    (tabId, changeInfo, tab) => {
        void ready
            .then(() => {
                if (permanentTabs.handleSessionRestoreUpdated(tabId, tab)) {
                    startReconciliation();
                    return;
                }
                return permanentTabs.handleUpdated(tabId, tab, changeInfo);
            })
            .catch(console.error);
    },
    { properties: ['pinned', 'mutedInfo', 'url'] },
);

browser.tabs.onRemoved.addListener((tabId) => {
    if (permanentTabs.handleRemoved(tabId)) {
        startReconciliation();
    }
});

browser.windows.onCreated.addListener((window) => {
    if (permanentTabs.handleWindowCreated(window)) {
        startReconciliation();
    }
});

browser.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install' || details.reason === 'update') {
        void ready.then(() => permanentTabs.importExisting()).catch(console.error);
    }
});

browser.runtime.onStartup.addListener(() => {
    startReconciliation();
});
