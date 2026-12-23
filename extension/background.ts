import { PermanentTabs } from './permanent-tabs';

const permanentTabs = new PermanentTabs(browser);
const ready = permanentTabs.initialize().catch((error) => {
    console.error('Permanent Tab Actions could not initialize:', error);
    throw error;
});

const noteStartupActivity = () => permanentTabs.noteStartupActivity();

browser.tabs.onUpdated.addListener(
    (tabId, changeInfo, tab) => {
        void ready.then(() => permanentTabs.handleUpdated(tabId, tab, changeInfo)).catch(console.error);
    },
    { properties: ['pinned', 'mutedInfo', 'url'] },
);

browser.tabs.onRemoved.addListener((tabId) => {
    permanentTabs.handleRemoved(tabId);
});

browser.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') void ready.then(() => permanentTabs.importExisting()).catch(console.error);
});

browser.runtime.onStartup.addListener(() => {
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
            browser.tabs.onCreated.removeListener(noteStartupActivity);
            browser.windows.onCreated.removeListener(noteStartupActivity);
            console.error(error);
        });
});
