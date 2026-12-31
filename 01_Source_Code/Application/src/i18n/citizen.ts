export type InterfaceLanguage = 'en' | 'mr' | 'hi';

export interface CitizenStrings {
  appName: string;
  navHome: string;
  navNewComplaint: string;
  navMyTickets: string;
  navMore: string;
  heroTitleStart: string;
  heroTitleHighlight: string;
  heroSubtitle: string;
  speakCta: string;
  typeCta: string;
  trackTitle: string;
  trackSubtitle: string;
  recentActivity: string;
  viewAll: string;
  privacyLine: string;
  offlineTitle: string;
  offlineMessage: string;
  offlineMessageMemory: string;
  emptyTicketsTitle: string;
  emptyTicketsDesc: string;
  emptyTicketsAction: string;
  composeTitle: string;
  anyLanguageHint: string;
  tabVoice: string;
  tabText: string;
  voiceIdleTitle: string;
  voiceIdleSubtitle: string;
  voiceRecordBtn: string;
  voiceRecordingLabel: string;
  voiceRecordingHint: string;
  aiEstimateLabel: string;
  voiceStopBtn: string;
  voiceReadyTitle: string;
  voicePlayAria: string;
  voicePauseAria: string;
  voiceDeleteAria: string;
  voiceReRecordBtn: string;
  voiceLocalOnlyNote: string;
  voiceRetainedAfterFailureNote: string;
  voiceRetainedAfterSuccessNote: string;
  voiceOrUploadLabel: string;
  voiceReplaceAudioLabel: string;
  voiceRetranscribeBtn: string;
  voiceRetranscribeConfirmTitle: string;
  voiceRetranscribeConfirmDesc: string;
  voiceRetranscribeConfirmBtn: string;
  voiceKeepEditedTranscriptBtn: string;
  voiceChooseAudioLabel: string;
  voiceFileHelper: string;
  voiceTranscribeBtn: string;
  voiceTranscribingLabel: string;
  voiceCancelBtn: string;
  voiceRetryBtn: string;
  voiceMicRationaleTitle: string;
  voiceMicRationaleDesc: string;
  voiceAllowMicBtn: string;
  voiceMicDeniedTitle: string;
  voiceMicDeniedDesc: string;
  voiceMicPermDeniedDesc: string;
  voiceOpenSettingsBtn: string;
  voiceMicUnavailableErr: string;
  voiceEmptyErr: string;
  voiceInterruptedNote: string;
  voiceMaxDurationNote: string;
  voiceUnsupportedFileErr: string;
  voiceTooLargeFileErr: string;
  voiceTranscribeOfflineErr: string;
  voiceTranscribeTimeoutErr: string;
  voiceTranscribeUnavailableErr: string;
  voiceTranscribeIncompleteErr: string;
  voiceTranscribeRateLimitErr: string;
  voiceTranscribeFailedErr: string;
  voiceTranscriptHeading: string;
  voiceTranscriptLabel: string;
  voiceNormalizedLabel: string;
  voiceUseTranscriptBtn: string;
  voiceContinueToReviewBtn: string;
  voiceEditInTextBtn: string;
  voiceReplaceDialogTitle: string;
  voiceReplaceDialogDesc: string;
  voiceReplaceConfirmBtn: string;
  voiceKeepTypedBtn: string;
  voiceDraftAppliedNote: string;
  voiceNoAutoSubmitNote: string;
  switchToText: string;
  preparingReviewLabel: string;
  intakeFallbackNote: string;
  reviewTitle: string;
  reviewOriginalLabel: string;
  reviewNormalizedLabel: string;
  reviewNormalizedHint: string;
  reviewSummaryLabel: string;
  reviewSummaryEditedNote: string;
  reviewTalukaLabel: string;
  reviewTalukaPlaceholder: string;
  reviewLocalityLabel: string;
  reviewLocalityPlaceholder: string;
  reviewMissingTitle: string;
  reviewMissingLocation: string;
  reviewMissingTranslation: string;
  reviewMissingGeneric: string;
  reviewEditComplaintBtn: string;
  reviewSubmitBtn: string;
  reviewSubmittingBtn: string;
  reviewSubmitOfflineErr: string;
  reviewSubmitUnreachableErr: string;
  reviewSubmitTimeoutErr: string;
  reviewSubmitValidationErr: string;
  reviewSubmitConflictErr: string;
  reviewSubmitRateLimitErr: string;
  reviewSubmitServerErr: string;
  reviewSubmitRetrySameBtn: string;
  reviewDirectFallbackNote: string;
  reviewBackDialogTitle: string;
  reviewBackDialogDesc: string;
  reviewKeepReviewingBtn: string;
  reviewDiscardEditsBtn: string;
  resultTitle: string;
  resultReplayedTitle: string;
  resultSubtitle: string;
  resultReplayedSubtitle: string;
  resultTicketIdLabel: string;
  resultStatusLabel: string;
  resultCategoryLabel: string;
  resultDepartmentLabel: string;
  resultExpectedLabel: string;
  resultResponseLabel: string;
  resultManualReviewNote: string;
  resultStorageWarningTitle: string;
  resultStorageWarningDesc: string;
  resultViewTicketBtn: string;
  resultReturnHomeBtn: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  descriptionEmptyError: string;
  descriptionTooLongError: string;
  areaLabel: string;
  areaPlaceholder: string;
  continueBtn: string;
  draftReadyTitle: string;
  draftReadyMessage: string;
  draftSavedSecurely: string;
  draftMemoryOnlyNote: string;
  clearDraftBtn: string;
  discardTitle: string;
  discardDesc: string;
  discardConfirm: string;
  continueEditing: string;
  saveAndLeave: string;
  ticketsTitle: string;
  ticketsInfoNote: string;
  ticketsSearchPlaceholder: string;
  ticketsFilterAll: string;
  ticketsFilterActive: string;
  ticketsFilterConfirm: string;
  ticketsFilterResolved: string;
  ticketsFilterClosed: string;
  ticketsNoMatchesTitle: string;
  ticketsNoMatchesDesc: string;
  ticketsRefreshBtn: string;
  ticketsLoadOlderBtn: string;
  ticketsLastUpdatePrefix: string;
  lookupOpenBtn: string;
  lookupTitle: string;
  lookupDesc: string;
  lookupIdLabel: string;
  lookupIdPlaceholder: string;
  lookupTokenLabel: string;
  lookupTokenPlaceholder: string;
  lookupSubmitBtn: string;
  lookupInvalidInputErr: string;
  lookupUnauthorizedErr: string;
  lookupNotFoundErr: string;
  lookupSuccessNote: string;
  detailTitle: string;
  detailCopyIdLabel: string;
  detailCopiedMsg: string;
  detailDescriptionLabel: string;
  detailLocationLabel: string;
  detailPriorityLabel: string;
  detailSubmittedLabel: string;
  detailActivityTitle: string;
  detailNoActionsNote: string;
  detailActionsUnavailableNote: string;
  detailConfirmBtn: string;
  detailDisputeBtn: string;
  detailReopenBtn: string;
  detailConfirmDialogTitle: string;
  detailConfirmDialogDesc: string;
  detailConfirmActionBtn: string;
  detailDisputeSheetTitle: string;
  detailReopenSheetTitle: string;
  detailDisputeReasonLabel: string;
  detailDisputeReasonPlaceholder: string;
  detailDisputeEmptyErr: string;
  detailDisputeSubmitBtn: string;
  detailActionSuccessConfirm: string;
  detailActionSuccessDispute: string;
  detailActionConflictErr: string;
  detailActionAmbiguousErr: string;
  detailActionFailedErr: string;
  detailResolutionQuestion: string;
  detailResolutionYesBtn: string;
  detailResolutionNoBtn: string;
  statusSubmitted: string;
  statusInProgress: string;
  statusPendingConfirmation: string;
  statusResolved: string;
  statusClosed: string;
  badgeManualReview: string;
  priorityLow: string;
  priorityMedium: string;
  priorityHigh: string;
  priorityCritical: string;
  pendingRecheckBtn: string;
  pendingRecheckDesc: string;
  pendingRecheckReady: string;
  pendingSendBtn: string;
  detailRemoveLocalBtn: string;
  detailRemoveLocalTitle: string;
  detailRemoveLocalDesc: string;
  detailRemoveLocalConfirm: string;
  timelineSubmitted: string;
  timelineAssignedPrefix: string;
  timelineUpdateTitle: string;
  timelineResolutionRecorded: string;
  timelineDisputedTitle: string;
  loadingTickets: string;
  ticketLoadErrorTitle: string;
  ticketLoadErrorMsg: string;
  partialTicketLoadMsg: string;
  retryBtn: string;
  moreTitle: string;
  appLangLabel: string;
  appLangHelper: string;
  storageSecureLabel: string;
  storageMemoryTitle: string;
  storageMemoryDesc: string;
  privacyCardTitle: string;
  privacyCardDesc: string;
  backLabel: string;
  closeLabel: string;
  langSheetTitle: string;
  expectedResolutionPrefix: string;
  manualReviewLabel: string;
  pendingTitle: string;
  pendingMenuDesc: string;
  pendingBannerTitle: string;
  pendingBannerDesc: string;
  pendingBannerOpenBtn: string;
  pendingInfoSecure: string;
  pendingInfoMemory: string;
  pendingEmptyTitle: string;
  pendingEmptyDesc: string;
  pendingEmptyAction: string;
  pendingSavedPrefix: string;
  pendingStatusWaiting: string;
  pendingStatusSending: string;
  pendingStatusUncertain: string;
  pendingStatusRecovery: string;
  pendingStatusConflict: string;
  pendingDescWaiting: string;
  pendingDescSending: string;
  pendingDescUncertain: string;
  pendingDescUncertainNoE05: string;
  pendingDescRecovery: string;
  pendingDescConflict: string;
  pendingQueuedNoticeTitle: string;
  pendingQueuedNoticeDesc: string;
  pendingErrInvalidNonce: string;
  pendingErrE05Disabled: string;
  pendingErrUnverified: string;
  pendingErrOriginUnprotected: string;
  pendingErrUnavailable: string;
  pendingErrInterrupted: string;
  pendingErrStorageFailed: string;
  pendingErrVerifyFailed: string;
  pendingErrOffline: string;
  pendingErrRateLimit: string;
  pendingErrValidation: string;
  pendingRetryBtn: string;
  pendingRecoverBtn: string;
  pendingViewTicketBtn: string;
  pendingCheckTicketsBtn: string;
  pendingRemoveBtn: string;
  pendingDiscardSafeTitle: string;
  pendingDiscardSafeDesc: string;
  pendingDiscardSafeConfirm: string;
  pendingDiscardRiskyTitle: string;
  pendingDiscardRiskyDesc: string;
  pendingDiscardRiskyConfirm: string;
  pendingSuccessCreated: string;
  pendingSuccessExisting: string;
  pendingSuccessRecovered: string;
  reviewQueuedOfflineBtn: string;
  resultNeedsRecoveryNote: string;
  resultRecoverAccessBtn: string;
  e01AddDetailsBtn: string;
  e01SheetTitle: string;
  e01LoadingLabel: string;
  e01OptionalDetailsNote: string;
  e01VerifiedGapsNote: string;
  e01PolicyLabel: string;
  e01NoFieldsNote: string;
  e01DisabledErr: string;
  e01UnavailableErr: string;
  e01SchemaLoadErr: string;
  e01OfflineErr: string;
  e01YesLabel: string;
  e01NoLabel: string;
  e01SelectPlaceholder: string;
  e01ClearAnswerBtn: string;
  e01RangeHint: string;
  e01IntegerHint: string;
  e01RangeErr: string;
  e01IntegerErr: string;
  e01EnumErr: string;
  e01ServerInvalidFieldErr: string;
  e01ServerMissingFieldErr: string;
  e01UnsupportedFieldNote: string;
  e01FixErrorsErr: string;
  e01EmptySubmitHint: string;
  e01SaveBtn: string;
  e01SavingBtn: string;
  e01SavedCompleteMsg: string;
  e01PartialMissingMsg: string;
  e01PartialInvalidMsg: string;
  e01UnauthorizedErr: string;
  e01TicketNotFoundErr: string;
  e01ConflictErr: string;
  e01ValidationErr: string;
  e01InterruptedErr: string;
  e01SaveFailedErr: string;
  e01DiscardTitle: string;
  e01DiscardDesc: string;
  e01DiscardConfirm: string;
  mediaTitle: string;
  mediaHelper: string;
  mediaTakePhoto: string;
  mediaRecordVideo: string;
  mediaChooseFile: string;
  mediaRemove: string;
  mediaPhotoLabel: string;
  mediaVideoLabel: string;
  mediaPreparing: string;
  mediaErrTooLarge: string;
  mediaErrUnsupported: string;
  mediaErrCamera: string;
  mediaErrProcessing: string;
  mediaErrLimit: string;
  mediaOfflineNote: string;
  mediaAddLaterNote: string;
  mediaSendBtn: string;
  mediaWaiting: string;
  mediaUploading: string;
  mediaSent: string;
  mediaRetryBtn: string;
  mediaFailNetwork: string;
  mediaFailServer: string;
  mediaFailRejected: string;
  mediaFailUnauthorized: string;
  mediaFailNotSupported: string;
  mediaSavedTitle: string;
  mediaShowVideo: string;
  mediaLoadErr: string;
  callCta: string;
  callCtaDesc: string;
  callTitle: string;
  callIntro: string;
  callPrivacy: string;
  callFilesNote: string;
  callStart: string;
  callAgain: string;
  callEnd: string;
  callMute: string;
  callUnmute: string;
  callConnecting: string;
  callLive: string;
  callMuted: string;
  callEnded: string;
  callYou: string;
  callTranscript: string;
  callFiled: string;
  callFiledDesc: string;
  callOpenTicket: string;
  callUncertain: string;
  callUncertainDesc: string;
  callRecover: string;
  callRecoverDesc: string;
  callOpenPending: string;
  callErrMic: string;
  callErrMicUnavailable: string;
  callErrSession: string;
  callErrLost: string;
  callOffline: string;
  callRole: string;
  callSpeaker: string;
  callAudio: string;
  callCaptions: string;
  callCaptionsEmpty: string;
  callClose: string;
  callRouteEarpiece: string;
  callRouteWired: string;
  callRouteBluetooth: string;
  callRouteHint: string;
  callRouteFailed: string;
  mediaDeleteTitle: string;
  mediaDeleteDesc: string;
  mediaDeleteErr: string;
}

const EN: CitizenStrings = {
  appName: 'AXIOM ZERO',
  navHome: 'Home',
  navNewComplaint: 'New Complaint',
  navMyTickets: 'My Tickets',
  navMore: 'More',
  heroTitleStart: 'Your Voice.',
  heroTitleHighlight: 'Our Priority.',
  heroSubtitle: 'Report a civic issue quickly and track updates on this device.',
  speakCta: 'Speak your complaint',
  typeCta: 'Type your complaint',
  trackTitle: 'Track a complaint',
  trackSubtitle: 'View saved complaints on this device',
  recentActivity: 'Recent activity',
  viewAll: 'View all',
  privacyLine: 'Text and voice notes are screened for personal information before processing.',
  offlineTitle: 'You are offline',
  offlineMessage: 'You are offline. Saved complaints stay on this device until you send them when connected.',
  offlineMessageMemory: 'Your typed draft stays on this screen while the app remains open.',
  emptyTicketsTitle: 'No complaints saved yet',
  emptyTicketsDesc: 'Complaints submitted from this device will appear here for easy tracking.',
  emptyTicketsAction: 'New Complaint',
  composeTitle: 'New Complaint',
  anyLanguageHint: 'Write or speak in any language. We translate it automatically.',
  tabVoice: 'Voice',
  tabText: 'Text',
  voiceIdleTitle: 'Speak your complaint',
  voiceIdleSubtitle: 'Up to 2 minutes. Press Record to start.',
  voiceRecordBtn: 'Record',
  voiceRecordingLabel: 'Recording...',
  voiceRecordingHint: 'Mention what happened and the nearest landmark.',
  aiEstimateLabel: 'AI estimate',
  voiceStopBtn: 'Stop',
  voiceReadyTitle: 'Voice note ready',
  voicePlayAria: 'Play recording',
  voicePauseAria: 'Pause recording',
  voiceDeleteAria: 'Delete recording',
  voiceReRecordBtn: 'Record again',
  voiceLocalOnlyNote: 'Saved temporarily on this device until you tap Transcribe.',
  voiceRetainedAfterFailureNote: 'Your recording is still saved on this device so you can retry safely.',
  voiceRetainedAfterSuccessNote: 'Audio stays temporarily on this device until you discard or replace it.',
  voiceOrUploadLabel: 'Or upload an audio file',
  voiceReplaceAudioLabel: 'Replace with another audio file',
  voiceRetranscribeBtn: 'Transcribe again',
  voiceRetranscribeConfirmTitle: 'Discard your transcript edits?',
  voiceRetranscribeConfirmDesc: 'You edited the recognized text. Transcribing again will replace those edits.',
  voiceRetranscribeConfirmBtn: 'Transcribe again',
  voiceKeepEditedTranscriptBtn: 'Keep my edits',
  voiceChooseAudioLabel: 'Choose audio file',
  voiceFileHelper: 'MP3, M4A, WAV, OGG, or WebM · max\u00A010\u00A0MB',
  voiceTranscribeBtn: 'Transcribe voice note',
  voiceTranscribingLabel: 'Transcribing your voice note...',
  voiceCancelBtn: 'Cancel',
  voiceRetryBtn: 'Try transcription again',
  voiceMicRationaleTitle: 'Microphone access needed',
  voiceMicRationaleDesc: 'AXIOM ZERO uses your microphone only while you record a complaint.',
  voiceAllowMicBtn: 'Allow microphone',
  voiceMicDeniedTitle: 'Microphone access denied',
  voiceMicDeniedDesc: 'Allow microphone access to record, or upload an audio file or type your complaint.',
  voiceMicPermDeniedDesc: 'Microphone permission is turned off in Settings. Open Settings to enable it, or type your complaint.',
  voiceOpenSettingsBtn: 'Open Settings',
  voiceMicUnavailableErr: 'Microphone is unavailable right now. You can upload an audio file or type instead.',
  voiceEmptyErr: 'The recording was empty or too short. Please try again.',
  voiceInterruptedNote: 'Recording stopped automatically because the app paused or was interrupted.',
  voiceMaxDurationNote: 'Maximum 2-minute recording limit reached. You can review and transcribe it now.',
  voiceUnsupportedFileErr: 'Unsupported audio format. Please choose MP3, M4A, WAV, OGG, or WebM.',
  voiceTooLargeFileErr: 'This audio file is larger than 10 MB. Please choose a smaller file.',
  voiceTranscribeOfflineErr: 'You are offline. Your recording is kept on this device so you can retry when connected.',
  voiceTranscribeTimeoutErr: 'Transcription took too long. Your recording is safe — please retry.',
  voiceTranscribeUnavailableErr: 'Voice transcription is currently unavailable on the server. You can keep your recording or type your complaint.',
  voiceTranscribeIncompleteErr: 'The voice note was unclear or too long. Please record a shorter note or type your complaint.',
  voiceTranscribeRateLimitErr: 'Too many requests right now. Please wait a moment and try again.',
  voiceTranscribeFailedErr: 'Could not transcribe right now. Your recording is kept safely on this device.',
  voiceTranscriptHeading: 'Review transcript',
  voiceTranscriptLabel: 'Recognized complaint text',
  voiceNormalizedLabel: 'English summary',
  voiceUseTranscriptBtn: 'Use this text in complaint',
  voiceContinueToReviewBtn: 'Continue to review',
  voiceEditInTextBtn: 'Edit in text box',
  voiceReplaceDialogTitle: 'Replace typed complaint?',
  voiceReplaceDialogDesc: 'You already typed text in this complaint. Replace it with this transcript, or keep what you typed?',
  voiceReplaceConfirmBtn: 'Replace with transcript',
  voiceKeepTypedBtn: 'Keep my typed text',
  voiceDraftAppliedNote: 'Transcript copied to your complaint text. You can edit it anytime before continuing.',
  voiceNoAutoSubmitNote: 'Nothing is submitted automatically. You review your text before sending.',
  switchToText: 'Type your complaint',
  preparingReviewLabel: 'Preparing your complaint for review...',
  intakeFallbackNote: 'Automatic summary is unavailable right now. You can review and edit your complaint directly below.',
  reviewTitle: 'Review complaint',
  reviewOriginalLabel: 'Original complaint',
  reviewNormalizedLabel: 'Complaint text to submit',
  reviewNormalizedHint: 'Please check and correct any details before submitting.',
  reviewSummaryLabel: 'Summary',
  reviewSummaryEditedNote: 'Your edits will be used to update the summary when you submit.',
  reviewTalukaLabel: 'Taluka (optional)',
  reviewTalukaPlaceholder: 'e.g. Haveli, Pune',
  reviewLocalityLabel: 'Area or landmark (optional)',
  reviewLocalityPlaceholder: 'e.g. Station Road',
  reviewMissingTitle: 'Helpful details missing',
  reviewMissingLocation: 'Adding an area or landmark helps the department locate the issue faster.',
  reviewMissingTranslation: 'Automatic translation was unavailable. Please review your complaint text before submitting.',
  reviewMissingGeneric: 'Please check your complaint details to make sure nothing important is missing.',
  reviewEditComplaintBtn: 'Edit complaint',
  reviewSubmitBtn: 'Submit complaint',
  reviewSubmittingBtn: 'Submitting complaint...',
  reviewSubmitOfflineErr: 'You are offline. Your complaint was not sent and your draft is saved.',
  reviewSubmitUnreachableErr: 'We could not reach the service. Your complaint was not sent and your draft is saved. Please try again.',
  reviewSubmitTimeoutErr: 'We did not receive a response in time. Your complaint may already have been received. Please check My Tickets before submitting again.',
  reviewSubmitValidationErr: 'Please check your complaint text and location details, then try again.',
  reviewSubmitConflictErr: 'This submission conflicted with an earlier request. Please review your details before trying again.',
  reviewSubmitRateLimitErr: 'Too many requests right now. Please wait a moment and try again.',
  reviewSubmitServerErr: 'The service could not complete your request right now. Your draft is safe.',
  reviewSubmitRetrySameBtn: 'Retry safely',
  reviewDirectFallbackNote: 'Your original text is ready to review below.',
  reviewBackDialogTitle: 'Keep your review changes?',
  reviewBackDialogDesc: 'Going back will keep your complaint text. Do you want to stay on review or return to edit?',
  reviewKeepReviewingBtn: 'Stay on review',
  reviewDiscardEditsBtn: 'Return to edit',
  resultTitle: 'Complaint submitted',
  resultReplayedTitle: 'Complaint already received',
  resultSubtitle: 'Your complaint has been recorded successfully.',
  resultReplayedSubtitle: 'This complaint was already received earlier. No duplicate was created.',
  resultTicketIdLabel: 'Ticket ID',
  resultStatusLabel: 'Current status',
  resultCategoryLabel: 'Category',
  resultDepartmentLabel: 'Department',
  resultExpectedLabel: 'Expected resolution',
  resultResponseLabel: 'Update',
  resultManualReviewNote: 'An officer will review your complaint and assign the right department.',
  resultStorageWarningTitle: 'Please save your Ticket ID',
  resultStorageWarningDesc: 'Your complaint was submitted successfully, but this device could not save ticket access automatically. Do not submit it again.',
  resultViewTicketBtn: 'View ticket',
  resultReturnHomeBtn: 'Return home',
  descriptionLabel: 'Describe your complaint',
  descriptionPlaceholder: 'Write what happened and where it is located.',
  descriptionEmptyError: 'Please enter a description of your complaint.',
  descriptionTooLongError: 'Please keep your complaint within 2000 characters.',
  areaLabel: 'Area or landmark (optional)',
  areaPlaceholder: 'e.g. Station Road',
  continueBtn: 'Continue',
  draftReadyTitle: 'Draft checked',
  draftReadyMessage:
    'Your text looks good. Draft review and final submission will be available soon. No complaint has been sent yet.',
  draftSavedSecurely: 'Draft saved securely on this device.',
  draftMemoryOnlyNote: 'Temporary mode: draft clears if the app is closed.',
  clearDraftBtn: 'Clear draft',
  discardTitle: 'Unsent complaint draft',
  discardDesc: 'You have not sent this complaint yet. Would you like to continue editing, keep the draft for later, or discard it?',
  discardConfirm: 'Discard draft',
  continueEditing: 'Continue editing',
  saveAndLeave: 'Keep draft & go back',
  ticketsTitle: 'My Tickets',
  ticketsInfoNote:
    'Showing complaints saved on this device.',
  ticketsSearchPlaceholder: 'Search tickets',
  ticketsFilterAll: 'All',
  ticketsFilterActive: 'In progress',
  ticketsFilterConfirm: 'Action needed',
  ticketsFilterResolved: 'Resolved',
  ticketsFilterClosed: 'Closed',
  ticketsNoMatchesTitle: 'No matching tickets',
  ticketsNoMatchesDesc: 'Try a different search term or status filter.',
  ticketsRefreshBtn: 'Refresh',
  ticketsLoadOlderBtn: 'Load older tickets',
  ticketsLastUpdatePrefix: 'Latest update',
  lookupOpenBtn: 'Find with Ticket ID',
  lookupTitle: 'Track another complaint',
  lookupDesc: 'Enter both your Ticket ID and private access token. Ticket ID alone cannot open a complaint.',
  lookupIdLabel: 'Ticket ID',
  lookupIdPlaceholder: 'e.g. GRV-00804',
  lookupTokenLabel: 'Access token',
  lookupTokenPlaceholder: 'Enter your private ticket token',
  lookupSubmitBtn: 'Find ticket',
  lookupInvalidInputErr: 'Please enter both a Ticket ID and access token.',
  lookupUnauthorizedErr: 'That access token was not accepted for this Ticket ID.',
  lookupNotFoundErr: 'No ticket was found with that ID.',
  lookupSuccessNote: 'Ticket loaded and saved on this device.',
  detailTitle: 'Ticket details',
  detailCopyIdLabel: 'Copy ID',
  detailCopiedMsg: 'Ticket ID copied',
  detailDescriptionLabel: 'Complaint',
  detailLocationLabel: 'Location',
  detailPriorityLabel: 'Priority',
  detailSubmittedLabel: 'Submitted',
  detailActivityTitle: 'Activity',
  detailNoActionsNote: 'No action is needed from you right now. We will show options here once an officer updates this complaint.',
  detailActionsUnavailableNote: 'Available actions could not be confirmed. Refresh this ticket before making changes.',
  detailConfirmBtn: 'Confirm resolution',
  detailDisputeBtn: 'Dispute resolution',
  detailReopenBtn: 'Reopen complaint',
  detailConfirmDialogTitle: 'Confirm resolution?',
  detailConfirmDialogDesc: 'This marks your complaint as resolved and closed. You can still reopen it later if the issue returns.',
  detailConfirmActionBtn: 'Yes, confirm resolved',
  detailDisputeSheetTitle: 'Dispute resolution',
  detailReopenSheetTitle: 'Reopen complaint',
  detailDisputeReasonLabel: 'Tell us what is still unresolved',
  detailDisputeReasonPlaceholder: 'Briefly describe the remaining issue.',
  detailDisputeEmptyErr: 'Please enter a short reason before submitting.',
  detailDisputeSubmitBtn: 'Send feedback',
  detailActionSuccessConfirm: 'Thank you. Your complaint is now closed.',
  detailActionSuccessDispute: 'Your complaint has been reopened for officer review.',
  detailActionConflictErr: 'This ticket status changed on the server. Showing the latest update now.',
  detailActionAmbiguousErr: 'We could not confirm whether your update finished. We refreshed this ticket so you can check before trying again.',
  detailActionFailedErr: 'Could not update this ticket right now. Please try again.',
  detailResolutionQuestion: 'Has your problem been resolved?',
  detailResolutionYesBtn: "Yes, it's fixed",
  detailResolutionNoBtn: "No, it's still unresolved",
  statusSubmitted: 'Submitted',
  statusInProgress: 'In progress',
  statusPendingConfirmation: 'Awaiting your confirmation',
  statusResolved: 'Resolved',
  statusClosed: 'Closed',
  badgeManualReview: 'Officer review',
  priorityLow: 'Low',
  priorityMedium: 'Medium',
  priorityHigh: 'High',
  priorityCritical: 'Critical',
  pendingRecheckBtn: 'Check connection again',
  pendingRecheckDesc: 'We need to check duplicate protection. Checking won’t send your complaint.',
  pendingRecheckReady: 'Duplicate protection is available. Nothing was sent during this check.',
  pendingSendBtn: 'Send complaint',
  detailRemoveLocalBtn: 'Remove from this device',
  detailRemoveLocalTitle: 'Remove saved ticket?',
  detailRemoveLocalDesc: 'This only removes access from this device. It does NOT delete your complaint from the government server. You will need your Ticket ID and access token to view it again.',
  detailRemoveLocalConfirm: 'Remove from device',
  timelineSubmitted: 'Complaint submitted',
  timelineAssignedPrefix: 'Assigned to',
  timelineUpdateTitle: 'Update',
  timelineResolutionRecorded: 'Resolution recorded',
  timelineDisputedTitle: 'Citizen feedback sent',
  loadingTickets: 'Loading saved complaints',
  ticketLoadErrorTitle: 'Could not refresh',
  ticketLoadErrorMsg: 'Could not refresh saved complaints. Check your connection and try again.',
  partialTicketLoadMsg: 'Some saved complaints could not be refreshed. Showing the latest available updates.',
  retryBtn: 'Try again',
  moreTitle: 'More',
  appLangLabel: 'App language',
  appLangHelper: 'Changes interface text only. You can write or speak complaints in any language.',
  storageSecureLabel: 'Saved securely on this device.',
  storageMemoryTitle: 'Temporary memory mode',
  storageMemoryDesc:
    'Secure device storage is unavailable in this environment. Saved items clear when the app closes.',
  privacyCardTitle: 'Privacy & safety',
  privacyCardDesc: 'Anyone who can unlock this phone may see your saved complaints. Keep your ticket access details private.',
  backLabel: 'Go back',
  closeLabel: 'Close',
  langSheetTitle: 'App language',
  expectedResolutionPrefix: 'Expected resolution',
  manualReviewLabel: 'An officer will review your complaint',
  pendingTitle: 'Pending submissions',
  pendingMenuDesc: 'Saved complaints waiting to send or restore access',
  pendingBannerTitle: 'Pending complaints on this device',
  pendingBannerDesc: 'Tap to send safely or restore ticket access.',
  pendingBannerOpenBtn: 'Review',
  pendingInfoSecure: 'Pending complaints are encrypted and kept privately on this device. Nothing is sent automatically.',
  pendingInfoMemory: 'Temporary mode: pending items clear if the app closes.',
  pendingEmptyTitle: 'All caught up',
  pendingEmptyDesc: 'You have no complaints waiting to send or recover.',
  pendingEmptyAction: 'New Complaint',
  pendingSavedPrefix: 'Saved',
  pendingStatusWaiting: 'Waiting for connection',
  pendingStatusSending: 'Sending now',
  pendingStatusUncertain: 'Outcome needs check',
  pendingStatusRecovery: 'Restore access needed',
  pendingStatusConflict: 'Needs review',
  pendingDescWaiting: 'Your complaint is ready to send when you are online.',
  pendingDescSending: 'Sending your complaint now. Please wait.',
  pendingDescUncertain: 'We did not get a clear reply. Retry safely to check without creating a duplicate.',
  pendingDescUncertainNoE05: 'We could not confirm whether this complaint was received. Please check My Tickets before submitting again.',
  pendingDescRecovery: 'Your complaint was received, and access can be restored safely on this device.',
  pendingDescConflict: 'These details conflicted with an earlier request. Check My Tickets before starting a new complaint.',
  pendingQueuedNoticeTitle: 'Saved for later sending',
  pendingQueuedNoticeDesc: 'You are offline, so your complaint is saved safely on this device. Send it when connected.',
  pendingErrInvalidNonce: 'We could not verify access details for this complaint. It will not be resubmitted automatically.',
  pendingErrE05Disabled: 'Safe retry and access recovery are currently turned off on this server. Check My Tickets before submitting again.',
  pendingErrUnverified: 'Could not confirm whether this server protects against duplicate complaints. Check My Tickets before trying again.',
  pendingErrOriginUnprotected: 'We cannot safely retry this complaint because duplicate protection was not confirmed when it was first sent. Please check My Tickets before submitting again.',
  pendingErrUnavailable: 'Recovery service is temporarily unavailable. Please try again later.',
  pendingErrInterrupted: 'The connection stopped during the request. Your saved details remain safe on this device.',
  pendingErrStorageFailed: 'Your ticket access could not be saved on this device yet. Do not submit a new complaint.',
  pendingErrVerifyFailed: 'Could not confirm ticket access yet. Your saved details remain safe so you can try again.',
  pendingErrOffline: 'You are offline. Try again once connected.',
  pendingErrRateLimit: 'Too many requests right now. Please wait a moment and try again.',
  pendingErrValidation: 'Please check your complaint details before trying again.',
  pendingRetryBtn: 'Retry safely',
  pendingRecoverBtn: 'Recover access',
  pendingViewTicketBtn: 'View ticket',
  pendingCheckTicketsBtn: 'Check My Tickets',
  pendingRemoveBtn: 'Remove',
  pendingDiscardSafeTitle: 'Remove unsent complaint?',
  pendingDiscardSafeDesc: 'This complaint has not been sent yet. Removing it deletes it from this device.',
  pendingDiscardSafeConfirm: 'Remove complaint',
  pendingDiscardRiskyTitle: 'Remove saved recovery record?',
  pendingDiscardRiskyDesc: 'This complaint may already exist on the government server. Removing this record from your device may permanently prevent you from restoring access to it here.',
  pendingDiscardRiskyConfirm: 'Remove anyway',
  pendingSuccessCreated: 'Your complaint has been submitted and saved.',
  pendingSuccessExisting: 'Your existing ticket access is valid and ready to view.',
  pendingSuccessRecovered: 'Ticket access restored and saved securely on this device.',
  reviewQueuedOfflineBtn: 'Save to send when online',
  resultNeedsRecoveryNote: 'This complaint is already recorded. Restore access on this device to view full updates.',
  resultRecoverAccessBtn: 'Recover access',
  e01AddDetailsBtn: 'Add details',
  e01SheetTitle: 'Additional details',
  e01LoadingLabel: 'Loading requested details',
  e01OptionalDetailsNote: 'You can optionally provide details below to help the department review your complaint faster. Existing saved answers are kept untouched.',
  e01VerifiedGapsNote: 'Some details still need attention based on your latest save.',
  e01PolicyLabel: 'Form version',
  e01NoFieldsNote: 'No extra details are requested for this complaint right now.',
  e01DisabledErr: 'Additional detail forms are currently turned off on this server.',
  e01UnavailableErr: 'Additional detail service is temporarily unavailable. Please try again later.',
  e01SchemaLoadErr: 'Could not load extra questions right now. Please try again.',
  e01OfflineErr: 'You are offline. Connect to the internet to load or save additional details.',
  e01YesLabel: 'Yes',
  e01NoLabel: 'No',
  e01SelectPlaceholder: 'Select an option',
  e01ClearAnswerBtn: 'Clear',
  e01RangeHint: 'Whole number from {min} to {max}',
  e01IntegerHint: 'Enter a whole number',
  e01RangeErr: 'Please enter a whole number between {min} and {max}.',
  e01IntegerErr: 'Please enter a valid whole number.',
  e01EnumErr: 'Please select one of the available options.',
  e01ServerInvalidFieldErr: 'This answer was not accepted. Please check and try again.',
  e01ServerMissingFieldErr: 'This detail is still missing.',
  e01UnsupportedFieldNote: 'This question format is not supported in this version of the app.',
  e01FixErrorsErr: 'Please fix the highlighted answers before saving.',
  e01EmptySubmitHint: 'Enter at least one detail before saving.',
  e01SaveBtn: 'Save details',
  e01SavingBtn: 'Saving details...',
  e01SavedCompleteMsg: 'Thank you. Your additional details have been saved.',
  e01PartialMissingMsg: 'Your entered details were saved, but some requested details are still missing.',
  e01PartialInvalidMsg: 'Some entered details need correction before they can be accepted.',
  e01UnauthorizedErr: 'Your access token was not accepted for this ticket.',
  e01TicketNotFoundErr: 'This ticket could not be found on the server.',
  e01ConflictErr: 'This ticket changed on the server. Please refresh and try again.',
  e01ValidationErr: 'Please check your entered details and try again.',
  e01InterruptedErr: 'The connection stopped while saving. Your entries are still here so you can try again.',
  e01SaveFailedErr: 'Could not save details right now. Your entries are preserved.',
  e01DiscardTitle: 'Discard unsaved details?',
  e01DiscardDesc: 'You entered details that have not been saved yet. Do you want to keep editing or discard them?',
  e01DiscardConfirm: 'Discard details',
  mediaTitle: 'Photos and videos (optional)',
  mediaHelper: 'Show the problem. Up to 5 files, 10 MB each. Keep videos under 30 seconds.',
  mediaTakePhoto: 'Take photo',
  mediaRecordVideo: 'Record video',
  mediaChooseFile: 'Choose from phone',
  mediaRemove: 'Remove',
  mediaPhotoLabel: 'Photo',
  mediaVideoLabel: 'Video',
  mediaPreparing: 'Preparing your file…',
  mediaErrTooLarge: 'This file is larger than 10 MB. Record a shorter video or choose a smaller file.',
  mediaErrUnsupported: 'This file type is not supported. Use a JPG, PNG or WebP photo, or an MP4, MOV or WebM video.',
  mediaErrCamera: 'The camera could not be opened. You can choose a file from your phone instead.',
  mediaErrProcessing: 'This video could not be prepared. Please record it again.',
  mediaErrLimit: 'You can add up to 5 photos or videos at a time.',
  mediaOfflineNote: 'Photos and videos cannot be saved while you are offline. Add them from My Tickets after your complaint is sent.',
  mediaAddLaterNote: 'Your photos and videos were not sent. Add them from My Tickets once this ticket opens there.',
  mediaSendBtn: 'Send photos and videos',
  mediaWaiting: 'Waiting to send',
  mediaUploading: 'Sending…',
  mediaSent: 'Sent',
  mediaRetryBtn: 'Try again',
  mediaFailNetwork: 'Not sent. Check your connection and try again.',
  mediaFailServer: 'Not sent because of a server problem. Please try again.',
  mediaFailRejected: 'The server did not accept this file.',
  mediaFailUnauthorized: 'Not sent. This ticket could not be verified on this phone.',
  mediaFailNotSupported: 'This server does not accept photos or videos yet.',
  mediaSavedTitle: 'Photos and videos on this ticket',
  mediaShowVideo: 'Play video',
  mediaLoadErr: 'Could not load this. Check your connection and try again.',
  callCta: 'Call Vaani',
  callCtaDesc: 'Talk to our AI assistant and file your complaint',
  callTitle: 'Call Vaani',
  callIntro: 'Vaani is an AI assistant. Speak in Marathi, Hindi, English or a mix.',
  callPrivacy: 'During the call, your voice goes to Google’s AI service. Don’t share your Aadhaar, PAN, bank details or OTPs.',
  callFilesNote: 'When you say yes, Vaani files your complaint and it appears in My Tickets.',
  callStart: 'Start call',
  callAgain: 'Call again',
  callEnd: 'End call',
  callMute: 'Mute',
  callUnmute: 'Unmute',
  callConnecting: 'Ringing…',
  callLive: 'Vaani is listening',
  callMuted: 'You are muted',
  callEnded: 'Call ended',
  callYou: 'You',
  callTranscript: 'Conversation',
  callFiled: 'Complaint filed',
  callFiledDesc: 'It is saved on this phone, under My Tickets.',
  callOpenTicket: 'View ticket',
  callUncertain: 'We can’t tell if your complaint was filed',
  callUncertainDesc: 'Open Pending submissions to check. Don’t file it again.',
  callRecover: 'Complaint filed, but this phone can’t open it yet',
  callRecoverDesc: 'Open Pending submissions to get access.',
  callOpenPending: 'Open pending submissions',
  callErrMic: 'Microphone permission is off. Allow it in Settings to call Vaani.',
  callErrMicUnavailable: 'The microphone could not be used. Close other apps using it and try again.',
  callErrSession: 'Vaani could not be reached. Please try again, or type your complaint.',
  callErrLost: 'The call was disconnected.',
  callOffline: 'You need an internet connection to call Vaani.',
  callRole: 'AI assistant',
  callSpeaker: 'Speaker',
  callAudio: 'Audio',
  callCaptions: 'Captions',
  callCaptionsEmpty: 'What you both say will appear here.',
  callClose: 'Close',
  callRouteEarpiece: 'Phone',
  callRouteWired: 'Wired headphones',
  callRouteBluetooth: 'Bluetooth',
  callRouteHint: 'To use Bluetooth, connect your headphones in the phone’s settings. They will then appear here.',
  callRouteFailed: 'Could not switch the sound. Please try again.',
  mediaDeleteTitle: 'Remove this from the ticket?',
  mediaDeleteDesc: 'Officers will no longer be able to see it. This cannot be undone.',
  mediaDeleteErr: 'Could not remove this. Please try again.',
};

const MR: CitizenStrings = {
  appName: 'AXIOM ZERO',
  navHome: 'मुख्यपृष्ठ',
  navNewComplaint: 'नवीन तक्रार',
  navMyTickets: 'माझ्या तक्रारी',
  navMore: 'अधिक',
  heroTitleStart: 'तुमचा आवाज.',
  heroTitleHighlight: 'आमचे प्राधान्य.',
  heroSubtitle: 'नागरी समस्या सहज नोंदवा आणि या उपकरणावर प्रगती पहा.',
  speakCta: 'तुमची तक्रार बोला',
  typeCta: 'तुमची तक्रार लिहा',
  trackTitle: 'तक्रार स्थिती पहा',
  trackSubtitle: 'या उपकरणावर जतन केलेल्या तक्रारी पहा',
  recentActivity: 'अलीकडील तक्रारी',
  viewAll: 'सर्व पहा',
  privacyLine: 'प्रक्रिया करण्यापूर्वी मजकूर आणि ध्वनी संदेशातील वैयक्तिक माहिती तपासली जाते.',
  offlineTitle: 'इंटरनेट कनेक्शन नाही',
  offlineMessage: 'तुम्ही ऑफलाइन आहात. जतन केलेल्या तक्रारी तुम्ही कनेक्शन आल्यावर पाठवेपर्यंत या उपकरणावर सुरक्षित राहतात.',
  offlineMessageMemory: 'ॲप उघडे असेपर्यंत तुमचा मसुदा या स्क्रीनवर राहील.',
  emptyTicketsTitle: 'अजून कोणतीही तक्रार जतन नाही',
  emptyTicketsDesc: 'या उपकरणावरून नोंदवलेल्या तक्रारी येथे दिसतील.',
  emptyTicketsAction: 'नवीन तक्रार',
  composeTitle: 'नवीन तक्रार',
  anyLanguageHint: 'कोणत्याही भाषेत लिहा किंवा बोला. भाषांतर आपोआप होते.',
  tabVoice: 'आवाज',
  tabText: 'मजकूर',
  voiceIdleTitle: 'तुमची तक्रार बोला',
  voiceIdleSubtitle: 'कमाल २ मिनिटे. सुरू करण्यासाठी रेकॉर्ड दाबा.',
  voiceRecordBtn: 'रेकॉर्ड',
  voiceRecordingLabel: 'रेकॉर्डिंग सुरू आहे...',
  voiceRecordingHint: 'काय घडले आणि जवळची ओळखीची खूण सांगा.',
  aiEstimateLabel: 'एआयचा अंदाज',
  voiceStopBtn: 'थांबवा',
  voiceReadyTitle: 'आवाज संदेश तयार आहे',
  voicePlayAria: 'रेकॉर्डिंग ऐका',
  voicePauseAria: 'रेकॉर्डिंग थांबवा',
  voiceDeleteAria: 'रेकॉर्डिंग हटवा',
  voiceReRecordBtn: 'पुन्हा रेकॉर्ड करा',
  voiceLocalOnlyNote: 'तुम्ही ट्रान्सक्राइब दाबेपर्यंत हा संदेश फक्त या उपकरणावर तात्पुरता जतन राहतो.',
  voiceRetainedAfterFailureNote: 'पुन्हा प्रयत्न करण्यासाठी तुमचे रेकॉर्डिंग या उपकरणावर अजून सुरक्षित आहे.',
  voiceRetainedAfterSuccessNote: 'तुम्ही हटवेपर्यंत किंवा बदलेपर्यंत ऑडिओ या उपकरणावर तात्पुरता राहतो.',
  voiceOrUploadLabel: 'किंवा ऑडिओ फाइल निवडा',
  voiceReplaceAudioLabel: 'दुसऱ्या ऑडिओ फाइलने बदला',
  voiceRetranscribeBtn: 'पुन्हा रूपांतरित करा',
  voiceRetranscribeConfirmTitle: 'मजकुरातील बदल काढायचे का?',
  voiceRetranscribeConfirmDesc: 'तुम्ही ओळखलेला मजकूर बदलला आहे. पुन्हा रूपांतरण केल्यास तुमचे बदल जातील.',
  voiceRetranscribeConfirmBtn: 'पुन्हा रूपांतरित करा',
  voiceKeepEditedTranscriptBtn: 'माझे बदल ठेवा',
  voiceChooseAudioLabel: 'ऑडिओ फाइल निवडा',
  voiceFileHelper: 'MP3, M4A, WAV, OGG किंवा WebM · कमाल\u00A010\u00A0MB',
  voiceTranscribeBtn: 'आवाज मजकुरात रूपांतरित करा',
  voiceTranscribingLabel: 'तुमच्या आवाजाचे मजकुरात रूपांतर सुरू आहे...',
  voiceCancelBtn: 'रद्द करा',
  voiceRetryBtn: 'पुन्हा मजकूर तयार करा',
  voiceMicRationaleTitle: 'मायक्रोफोन परवानगी आवश्यक आहे',
  voiceMicRationaleDesc: 'तुम्ही तक्रार रेकॉर्ड करत असतानाच AXIOM ZERO मायक्रोफोन वापरते.',
  voiceAllowMicBtn: 'मायक्रोफोन परवानगी द्या',
  voiceMicDeniedTitle: 'मायक्रोफोन परवानगी नाकारली',
  voiceMicDeniedDesc: 'रेकॉर्ड करण्यासाठी परवानगी द्या, किंवा ऑडिओ फाइल निवडा अथवा तक्रार लिहा.',
  voiceMicPermDeniedDesc: 'सेटिंग्जमध्ये मायक्रोफोन परवानगी बंद आहे. सुरू करण्यासाठी सेटिंग्ज उघडा किंवा तक्रार लिहा.',
  voiceOpenSettingsBtn: 'सेटिंग्ज उघडा',
  voiceMicUnavailableErr: 'मायक्रोफोन सध्या उपलब्ध नाही. ऑडिओ फाइल निवडा किंवा तक्रार लिहा.',
  voiceEmptyErr: 'रेकॉर्डिंग रिकामे किंवा खूप लहान होते. कृपया पुन्हा प्रयत्न करा.',
  voiceInterruptedNote: 'ॲप थांबल्याने किंवा व्यत्यय आल्याने रेकॉर्डिंग आपोआप थांबले.',
  voiceMaxDurationNote: 'कमाल २ मिनिटांची मर्यादा पूर्ण झाली. आता तुम्ही ते ऐकून मजकुरात रूपांतरित करू शकता.',
  voiceUnsupportedFileErr: 'असमर्थित ऑडिओ प्रकार. कृपया MP3, M4A, WAV, OGG किंवा WebM निवडा.',
  voiceTooLargeFileErr: 'ही ऑडिओ फाइल 10 MB पेक्षा मोठी आहे. कृपया लहान फाइल निवडा.',
  voiceTranscribeOfflineErr: 'इंटरनेट नाही. कनेक्शन आल्यावर पुन्हा प्रयत्न करण्यासाठी तुमचे रेकॉर्डिंग सुरक्षित आहे.',
  voiceTranscribeTimeoutErr: 'रूपांतरणास जास्त वेळ लागला. तुमचे रेकॉर्डिंग सुरक्षित आहे — कृपया पुन्हा प्रयत्न करा.',
  voiceTranscribeUnavailableErr: 'सर्व्हरवर आवाज रूपांतरण सध्या उपलब्ध नाही. रेकॉर्डिंग ठेवा किंवा तक्रार लिहा.',
  voiceTranscribeIncompleteErr: 'ध्वनी संदेश अस्पष्ट किंवा खूप मोठा होता. कृपया लहान संदेश रेकॉर्ड करा किंवा लिहा.',
  voiceTranscribeRateLimitErr: 'सध्या खूप विनंत्या आल्या आहेत. थोडा वेळ थांबून पुन्हा प्रयत्न करा.',
  voiceTranscribeFailedErr: 'सध्या रूपांतरण करता आले नाही. तुमचे रेकॉर्डिंग या उपकरणावर सुरक्षित आहे.',
  voiceTranscriptHeading: 'मजकूर तपासा',
  voiceTranscriptLabel: 'ओळखलेला तक्रार मजकूर',
  voiceNormalizedLabel: 'इंग्रजी सारांश',
  voiceUseTranscriptBtn: 'हा मजकूर तक्रारीत वापरा',
  voiceContinueToReviewBtn: 'तपासणीसाठी पुढे जा',
  voiceEditInTextBtn: 'मजकूर बदला',
  voiceReplaceDialogTitle: 'लिहिलेला मजकूर बदलायचा का?',
  voiceReplaceDialogDesc: 'तुम्ही आधीच मजकूर लिहिला आहे. तो या रूपांतरित मजकुराने बदलायचा की आधीचाच ठेवायचा?',
  voiceReplaceConfirmBtn: 'नवीन मजकूर वापरा',
  voiceKeepTypedBtn: 'माझा लिहिलेला मजकूर ठेवा',
  voiceDraftAppliedNote: 'हा मजकूर तक्रारीत जोडला आहे. पुढे जाण्यापूर्वी तुम्ही तो बदलू शकता.',
  voiceNoAutoSubmitNote: 'कोणतीही तक्रार आपोआप पाठवली जात नाही. तुम्ही तपासूनच पुढे जाल.',
  switchToText: 'मजकूर लिहा',
  preparingReviewLabel: 'तक्रार तपासणीसाठी तयार होत आहे...',
  intakeFallbackNote: 'स्वयंचलित सारांश सध्या उपलब्ध नाही. तुम्ही खाली तुमची तक्रार थेट तपासून सुधारू शकता.',
  reviewTitle: 'तक्रार तपासा',
  reviewOriginalLabel: 'मूळ तक्रार',
  reviewNormalizedLabel: 'पाठवायचा तक्रार मजकूर',
  reviewNormalizedHint: 'कृपया सबमिट करण्यापूर्वी तपशील तपासून घ्या.',
  reviewSummaryLabel: 'सारांश',
  reviewSummaryEditedNote: 'तुम्ही केलेल्या बदलांनुसार सबमिट करताना सारांश अद्ययावत होईल.',
  reviewTalukaLabel: 'तालुका (ऐच्छिक)',
  reviewTalukaPlaceholder: 'उदा. हवेली, पुणे',
  reviewLocalityLabel: 'परिसर किंवा खूण (ऐच्छिक)',
  reviewLocalityPlaceholder: 'उदा. स्टेशन रोड',
  reviewMissingTitle: 'काही उपयुक्त माहिती अपूर्ण आहे',
  reviewMissingLocation: 'परिसर किंवा खूण जोडल्यास विभागाला समस्या लवकर सापडेल.',
  reviewMissingTranslation: 'स्वयंचलित भाषांतर उपलब्ध नव्हते. कृपया सबमिट करण्यापूर्वी मजकूर तपासा.',
  reviewMissingGeneric: 'कृपया तक्रारीतील महत्त्वाची माहिती तपासून घ्या.',
  reviewEditComplaintBtn: 'तक्रार बदला',
  reviewSubmitBtn: 'तक्रार सबमिट करा',
  reviewSubmittingBtn: 'तक्रार पाठवत आहे...',
  reviewSubmitOfflineErr: 'इंटरनेट कनेक्शन नाही. तुमची तक्रार पाठवलेली नाही आणि मसुदा सुरक्षित आहे.',
  reviewSubmitUnreachableErr: 'सेवेशी संपर्क झाला नाही. तुमची तक्रार पाठवलेली नाही आणि मसुदा सुरक्षित आहे. कृपया पुन्हा प्रयत्न करा.',
  reviewSubmitTimeoutErr: 'वेळेत प्रतिसाद मिळाला नाही. कदाचित तुमची तक्रार नोंदवली गेली असेल. पुन्हा पाठवण्यापूर्वी माझ्या तक्रारी तपासा.',
  reviewSubmitValidationErr: 'कृपया मजकूर आणि ठिकाणाचा तपशील तपासून पुन्हा प्रयत्न करा.',
  reviewSubmitConflictErr: 'ही विनंती पूर्वीच्या विनंतीशी जुळली नाही. कृपया तपशील तपासा.',
  reviewSubmitRateLimitErr: 'सध्या खूप विनंत्या आल्या आहेत. थोडा वेळ थांबून पुन्हा प्रयत्न करा.',
  reviewSubmitServerErr: 'सध्या सेवा उपलब्ध नाही. तुमचा मसुदा सुरक्षित आहे.',
  reviewSubmitRetrySameBtn: 'सुरक्षितपणे पुन्हा प्रयत्न करा',
  reviewDirectFallbackNote: 'तुमचा मूळ मजकूर खाली तपासणीसाठी तयार आहे.',
  reviewBackDialogTitle: 'बदल ठेवायचे का?',
  reviewBackDialogDesc: 'मागे गेल्यास तुमचा तक्रार मजकूर सुरक्षित राहील. तपासणीवर राहायचे की संपादनावर जायचे?',
  reviewKeepReviewingBtn: 'तपासणीवर राहा',
  reviewDiscardEditsBtn: 'संपादनावर परत जा',
  resultTitle: 'तक्रार नोंदवली गेली',
  resultReplayedTitle: 'तक्रार आधीच नोंदवली आहे',
  resultSubtitle: 'तुमची तक्रार यशस्वीरित्या नोंदवली गेली आहे.',
  resultReplayedSubtitle: 'ही तक्रार आधीच मिळाली आहे. दुबार तक्रार तयार केलेली नाही.',
  resultTicketIdLabel: 'तिकीट क्रमांक',
  resultStatusLabel: 'सध्याची स्थिती',
  resultCategoryLabel: 'प्रकार',
  resultDepartmentLabel: 'विभाग',
  resultExpectedLabel: 'अपेक्षित निराकरण',
  resultResponseLabel: 'अद्यतन',
  resultManualReviewNote: 'अधिकारी तुमच्या तक्रारीची तपासणी करून योग्य विभाग नेमतील.',
  resultStorageWarningTitle: 'कृपया तिकीट क्रमांक लिहून ठेवा',
  resultStorageWarningDesc: 'तुमची तक्रार यशस्वीरित्या नोंदवली गेली आहे, परंतु या उपकरणावर प्रवेश जतन करता आला नाही. तक्रार पुन्हा पाठवू नका.',
  resultViewTicketBtn: 'तिकीट पहा',
  resultReturnHomeBtn: 'मुख्यपृष्ठावर जा',
  descriptionLabel: 'तुमची तक्रार लिहा',
  descriptionPlaceholder: 'काय समस्या आहे आणि ती कुठे आहे ते लिहा.',
  descriptionEmptyError: 'कृपया तक्रारीचा तपशील लिहा.',
  descriptionTooLongError: 'कृपया तक्रार 2000 अक्षरांपेक्षा कमी ठेवा.',
  areaLabel: 'परिसर किंवा खूण (ऐच्छिक)',
  areaPlaceholder: 'उदा. स्टेशन रोड',
  continueBtn: 'पुढे जा',
  draftReadyTitle: 'मसुदा तपासला आहे',
  draftReadyMessage:
    'तुमचा मजकूर तयार आहे. अंतिम तपासणी आणि सादरीकरण लवकरच उपलब्ध होईल. तक्रार अजून पाठवलेली नाही.',
  draftSavedSecurely: 'मसुदा या उपकरणावर सुरक्षितपणे जतन आहे.',
  draftMemoryOnlyNote: 'तात्पुरती स्थिती: ॲप बंद केल्यावर मसुदा साफ होईल.',
  clearDraftBtn: 'मसुदा साफ करा',
  discardTitle: 'अपाठवलेली तक्रार',
  discardDesc: 'तुम्ही ही तक्रार अजून पाठवलेली नाही. तुम्हाला लिहिणे सुरू ठेवायचे आहे, मसुदा जतन करायचा आहे की काढून टाकायचा आहे?',
  discardConfirm: 'काढून टाका',
  continueEditing: 'लिहिणे सुरू ठेवा',
  saveAndLeave: 'जतन करा आणि मागे जा',
  ticketsTitle: 'माझ्या तक्रारी',
  ticketsInfoNote:
    'या उपकरणावर जतन केलेल्या तक्रारी येथे दिसतात.',
  ticketsSearchPlaceholder: 'तक्रारी शोधा',
  ticketsFilterAll: 'सर्व',
  ticketsFilterActive: 'प्रगतीपथावर',
  ticketsFilterConfirm: 'पुष्टी बाकी',
  ticketsFilterResolved: 'निराकरण',
  ticketsFilterClosed: 'बंद',
  ticketsNoMatchesTitle: 'कोणतीही तक्रार सापडली नाही',
  ticketsNoMatchesDesc: 'वेगळे शब्द किंवा स्थिती फिल्टर वापरून पहा.',
  ticketsRefreshBtn: 'रिफ्रेश',
  ticketsLoadOlderBtn: 'जुन्या तक्रारी पहा',
  ticketsLastUpdatePrefix: 'ताजे अद्यतन',
  lookupOpenBtn: 'तिकीट क्रमांकाने शोधा',
  lookupTitle: 'दुसरी तक्रार शोधा',
  lookupDesc: 'तिकीट क्रमांक आणि खाजगी ॲक्सेस टोकन दोन्ही टाका. फक्त क्रमांकाने तक्रार उघडता येत नाही.',
  lookupIdLabel: 'तिकीट क्रमांक',
  lookupIdPlaceholder: 'उदा. GRV-00804',
  lookupTokenLabel: 'ॲक्सेस टोकन',
  lookupTokenPlaceholder: 'तुमचे खाजगी टोकन टाका',
  lookupSubmitBtn: 'तिकीट शोधा',
  lookupInvalidInputErr: 'कृपया तिकीट क्रमांक आणि ॲक्सेस टोकन दोन्ही टाका.',
  lookupUnauthorizedErr: 'या तिकीट क्रमांकासाठी दिलेले टोकन स्वीकारले गेले नाही.',
  lookupNotFoundErr: 'या क्रमांकाचे कोणतेही तिकीट सापडले नाही.',
  lookupSuccessNote: 'तिकीट उघडले आणि या उपकरणावर जतन केले.',
  detailTitle: 'तिकीट तपशील',
  detailCopyIdLabel: 'कॉपी करा',
  detailCopiedMsg: 'तिकीट क्रमांक कॉपी झाला',
  detailDescriptionLabel: 'तक्रार',
  detailLocationLabel: 'ठिकाण',
  detailPriorityLabel: 'प्राधान्य',
  detailSubmittedLabel: 'नोंदणी दिनांक',
  detailActivityTitle: 'प्रगती',
  detailNoActionsNote: 'सध्या तुमच्याकडून कोणत्याही कृतीची गरज नाही. अधिकारी अद्यतन केल्यावर पर्याय येथे दिसतील.',
  detailActionsUnavailableNote: 'उपलब्ध कृती तपासता आल्या नाहीत. बदल करण्यापूर्वी रिफ्रेश करा.',
  detailConfirmBtn: 'निराकरणाची पुष्टी करा',
  detailDisputeBtn: 'तक्रार पुन्हा उघडा',
  detailReopenBtn: 'तक्रार पुन्हा उघडा',
  detailConfirmDialogTitle: 'निराकरणाची पुष्टी करायची का?',
  detailConfirmDialogDesc: 'ही तक्रार पूर्ण होऊन बंद होईल. समस्या पुन्हा आल्यास तुम्ही ती नंतर पुन्हा उघडू शकता.',
  detailConfirmActionBtn: 'होय, पुष्टी करा',
  detailDisputeSheetTitle: 'निराकरणावर आक्षेप नोंदवा',
  detailReopenSheetTitle: 'तक्रार पुन्हा उघडा',
  detailDisputeReasonLabel: 'कोणती समस्या अजून बाकी आहे ते लिहा',
  detailDisputeReasonPlaceholder: 'बाकी राहिलेली समस्या थोडक्यात लिहा.',
  detailDisputeEmptyErr: 'कृपया पाठवण्यापूर्वी थोडक्यात कारण लिहा.',
  detailDisputeSubmitBtn: 'अभिप्राय पाठवा',
  detailActionSuccessConfirm: 'धन्यवाद. तुमची तक्रार आता बंद झाली आहे.',
  detailActionSuccessDispute: 'तुमची तक्रार पुन्हा तपासणीसाठी उघडली गेली आहे.',
  detailActionConflictErr: 'या तक्रारीची स्थिती सर्व्हरवर बदलली आहे. आता ताजी स्थिती दाखवत आहोत.',
  detailActionAmbiguousErr: 'तुमचे अद्यतन पूर्ण झाले की नाही ते तपासता आले नाही. आम्ही ताजी माहिती आणली आहे.',
  detailActionFailedErr: 'सध्या हे तिकीट अद्ययावत करता आले नाही. कृपया पुन्हा प्रयत्न करा.',
  detailResolutionQuestion: 'तुमची समस्या सुटली आहे का?',
  detailResolutionYesBtn: 'होय, समस्या सुटली',
  detailResolutionNoBtn: 'नाही, अजूनही समस्या आहे',
  statusSubmitted: 'नोंदवली',
  statusInProgress: 'प्रगतीपथावर',
  statusPendingConfirmation: 'तुमची पुष्टी बाकी',
  statusResolved: 'निराकरण झाले',
  statusClosed: 'बंद',
  badgeManualReview: 'अधिकारी तपासणी',
  priorityLow: 'कमी',
  priorityMedium: 'मध्यम',
  priorityHigh: 'उच्च',
  priorityCritical: 'अतितातडीचे',
  pendingRecheckBtn: 'जोडणी पुन्हा तपासा',
  pendingRecheckDesc: 'दुबार नोंद टाळता येते का ते तपासूया. तपासणी करताना तक्रार पाठवली जाणार नाही.',
  pendingRecheckReady: 'दुबार नोंद टाळण्याची सुविधा उपलब्ध आहे. तपासणी करताना तक्रार पाठवली नाही.',
  pendingSendBtn: 'तक्रार पाठवा',
  detailRemoveLocalBtn: 'या उपकरणावरून काढा',
  detailRemoveLocalTitle: 'जतन तिकीट काढायचे का?',
  detailRemoveLocalDesc: 'हे फक्त या उपकरणावरील प्रवेश काढते. सर्व्हरवरील तक्रार हटवली जात नाही. पुन्हा पाहण्यासाठी तिकीट क्रमांक व टोकन लागेल.',
  detailRemoveLocalConfirm: 'उपकरणावरून काढा',
  timelineSubmitted: 'तक्रार नोंदवली गेली',
  timelineAssignedPrefix: 'नेमलेला विभाग',
  timelineUpdateTitle: 'अद्यतन',
  timelineResolutionRecorded: 'निराकरण नोंदवले गेले',
  timelineDisputedTitle: 'नागरिक अभिप्राय पाठवला',
  loadingTickets: 'जतन केलेल्या तक्रारी आणत आहे',
  ticketLoadErrorTitle: 'अद्ययावत करता आले नाही',
  ticketLoadErrorMsg: 'तक्रारी अद्ययावत करता आल्या नाहीत. कृपया इंटरनेट तपासून पुन्हा प्रयत्न करा.',
  partialTicketLoadMsg: 'काही तक्रारी अद्ययावत करता आल्या नाहीत. उपलब्ध अद्यतने दाखवत आहोत.',
  retryBtn: 'पुन्हा प्रयत्न करा',
  moreTitle: 'अधिक',
  appLangLabel: 'ॲपची भाषा',
  appLangHelper: 'फक्त ॲपची भाषा बदलते. तक्रार कोणत्याही भाषेत करता येते.',
  storageSecureLabel: 'या उपकरणावर सुरक्षितपणे जतन केले आहे.',
  storageMemoryTitle: 'तात्पुरती मेमरी स्थिती',
  storageMemoryDesc:
    'येथे सुरक्षित स्टोरेज उपलब्ध नाही. ॲप बंद केल्यावर जतन माहिती साफ होते.',
  privacyCardTitle: 'गोपनीयता आणि सुरक्षितता',
  privacyCardDesc: 'तुमचा फोन उघडू शकणाऱ्या व्यक्तीला जतन केलेल्या तक्रारी दिसू शकतात. तक्रार पाहण्यासाठी लागणारी खाजगी माहिती कोणालाही देऊ नका.',
  backLabel: 'मागे जा',
  closeLabel: 'बंद करा',
  langSheetTitle: 'ॲपची भाषा',
  expectedResolutionPrefix: 'अपेक्षित निराकरण',
  manualReviewLabel: 'अधिकारी तुमच्या तक्रारीची तपासणी करतील',
  pendingTitle: 'प्रलंबित तक्रारी',
  pendingMenuDesc: 'पाठवण्यासाठी किंवा प्रवेश पुनर्प्राप्त करण्यासाठी जतन तक्रारी',
  pendingBannerTitle: 'या उपकरणावर प्रलंबित तक्रारी आहेत',
  pendingBannerDesc: 'सुरक्षितपणे पाठवण्यासाठी किंवा प्रवेश परत मिळवण्यासाठी टॅप करा.',
  pendingBannerOpenBtn: 'पहा',
  pendingInfoSecure: 'प्रलंबित तक्रारी या उपकरणावर खाजगी आणि सुरक्षित ठेवल्या आहेत. कोणतीही तक्रार आपोआप पाठवली जात नाही.',
  pendingInfoMemory: 'तात्पुरती स्थिती: ॲप बंद केल्यावर प्रलंबित नोंदी साफ होतील.',
  pendingEmptyTitle: 'सर्व अद्ययावत आहे',
  pendingEmptyDesc: 'पाठवण्यासाठी किंवा पुनर्प्राप्तीसाठी कोणतीही तक्रार प्रलंबित नाही.',
  pendingEmptyAction: 'नवीन तक्रार',
  pendingSavedPrefix: 'जतन',
  pendingStatusWaiting: 'इंटरनेटची प्रतीक्षा',
  pendingStatusSending: 'पाठवत आहे',
  pendingStatusUncertain: 'स्थिती तपासावी लागेल',
  pendingStatusRecovery: 'प्रवेश पुनर्प्राप्ती आवश्यक',
  pendingStatusConflict: 'तपासणी आवश्यक',
  pendingDescWaiting: 'इंटरनेट सुरू झाल्यावर तुमची तक्रार पाठवण्यासाठी तयार आहे.',
  pendingDescSending: 'तुमची तक्रार सध्या पाठवली जात आहे. कृपया थांबा.',
  pendingDescUncertain: 'स्पष्ट प्रतिसाद मिळाला नाही. दुबार तक्रार न करता सुरक्षितपणे पुन्हा प्रयत्न करा.',
  pendingDescUncertainNoE05: 'तक्रार नोंदवली गेली की नाही याची खात्री झाली नाही. पुन्हा पाठवण्यापूर्वी माझ्या तक्रारी तपासा.',
  pendingDescRecovery: 'तुमची तक्रार नोंदवली गेली आहे. या उपकरणावर प्रवेश सुरक्षितपणे परत मिळवता येईल.',
  pendingDescConflict: 'हा तपशील पूर्वीच्या विनंतीशी जुळला नाही. नवीन तक्रार नोंदवण्यापूर्वी माझ्या तक्रारी तपासा.',
  pendingQueuedNoticeTitle: 'नंतर पाठवण्यासाठी जतन केले',
  pendingQueuedNoticeDesc: 'तुम्ही ऑफलाइन आहात, त्यामुळे तक्रार सुरक्षित जतन केली आहे. कनेक्शन आल्यावर ती पाठवा.',
  pendingErrInvalidNonce: 'या तक्रारीची पडताळणी होऊ शकली नाही. ती आपोआप पुन्हा पाठवली जाणार नाही.',
  pendingErrE05Disabled: 'या सर्व्हरवर सुरक्षित पुनर्प्रयत्न आणि पुनर्प्राप्ती सध्या बंद आहे. पुन्हा पाठवण्यापूर्वी माझ्या तक्रारी तपासा.',
  pendingErrUnverified: 'हा सर्व्हर दुबार तक्रारी टाळतो की नाही याची खात्री करता आली नाही. पुन्हा प्रयत्न करण्यापूर्वी माझ्या तक्रारी तपासा.',
  pendingErrOriginUnprotected: 'ही तक्रार पहिल्यांदा पाठवताना दुबार संरक्षण तपासता आले नाही, त्यामुळे ती सुरक्षितपणे पुन्हा पाठवता येत नाही. कृपया पुन्हा नोंदवण्यापूर्वी माझ्या तक्रारी तपासा.',
  pendingErrUnavailable: 'पुनर्प्राप्ती सेवा तात्पुरती उपलब्ध नाही. कृपया नंतर पुन्हा प्रयत्न करा.',
  pendingErrInterrupted: 'विनंती दरम्यान कनेक्शन तुटले. तुमचा जतन तपशील सुरक्षित आहे.',
  pendingErrStorageFailed: 'या उपकरणावर तिकीट प्रवेश जतन करता आला नाही. नवीन तक्रार पाठवू नका.',
  pendingErrVerifyFailed: 'तिकीट प्रवेशाची खात्री अद्याप झाली नाही. पुन्हा प्रयत्न करण्यासाठी तपशील सुरक्षित आहे.',
  pendingErrOffline: 'तुम्ही ऑफलाइन आहात. इंटरनेट सुरू झाल्यावर पुन्हा प्रयत्न करा.',
  pendingErrRateLimit: 'सध्या खूप विनंत्या आल्या आहेत. थोडा वेळ थांबून पुन्हा प्रयत्न करा.',
  pendingErrValidation: 'पुन्हा प्रयत्न करण्यापूर्वी तक्रारीचा तपशील तपासा.',
  pendingRetryBtn: 'सुरक्षितपणे पुन्हा प्रयत्न करा',
  pendingRecoverBtn: 'प्रवेश पुनर्प्राप्त करा',
  pendingViewTicketBtn: 'तिकीट पहा',
  pendingCheckTicketsBtn: 'माझ्या तक्रारी पहा',
  pendingRemoveBtn: 'काढा',
  pendingDiscardSafeTitle: 'अपाठवलेली तक्रार काढायची का?',
  pendingDiscardSafeDesc: 'ही तक्रार अजून पाठवलेली नाही. ती काढल्यास या उपकरणावरून हटवली जाईल.',
  pendingDiscardSafeConfirm: 'तक्रार काढा',
  pendingDiscardRiskyTitle: 'पुनर्प्राप्ती नोंद काढायची का?',
  pendingDiscardRiskyDesc: 'ही तक्रार कदाचित सरकारी सर्व्हरवर आधीच नोंदवली गेली असेल. ही नोंद काढल्यास तुम्हाला येथे प्रवेश पुनर्प्राप्त करता येणार नाही.',
  pendingDiscardRiskyConfirm: 'तरीही काढा',
  pendingSuccessCreated: 'तुमची तक्रार यशस्वीरित्या नोंदवली आणि जतन केली गेली.',
  pendingSuccessExisting: 'तुमचा सध्याचा तिकीट प्रवेश वैध आहे.',
  pendingSuccessRecovered: 'तिकीट प्रवेश पुनर्प्राप्त झाला आणि सुरक्षितपणे जतन केला.',
  reviewQueuedOfflineBtn: 'ऑनलाइन आल्यावर पाठवण्यासाठी जतन करा',
  resultNeedsRecoveryNote: 'ही तक्रार आधीच नोंदवली गेली आहे. संपूर्ण माहिती पाहण्यासाठी प्रवेश पुनर्प्राप्त करा.',
  resultRecoverAccessBtn: 'प्रवेश पुनर्प्राप्त करा',
  e01AddDetailsBtn: 'अधिक माहिती जोडा',
  e01SheetTitle: 'अधिक माहिती',
  e01LoadingLabel: 'प्रश्नावली लोड होत आहे',
  e01OptionalDetailsNote: 'विभागाला तक्रार लवकर तपासण्यासाठी तुम्ही खालील माहिती ऐच्छिकपणे देऊ शकता. आधीची जतन उत्तरे सुरक्षित राहतात.',
  e01VerifiedGapsNote: 'ताज्या जतन केलेल्या माहितीनुसार काही तपशील अजून अपूर्ण किंवा चुकीचे आहेत.',
  e01PolicyLabel: 'फॉर्म आवृत्ती',
  e01NoFieldsNote: 'या तक्रारीसाठी सध्या कोणतीही अतिरिक्त माहिती मागवलेली नाही.',
  e01DisabledErr: 'या सर्व्हरवर अतिरिक्त माहिती फॉर्म सध्या बंद आहे.',
  e01UnavailableErr: 'अतिरिक्त माहिती सेवा तात्पुरती उपलब्ध नाही. कृपया नंतर पुन्हा प्रयत्न करा.',
  e01SchemaLoadErr: 'सध्या प्रश्न लोड करता आले नाहीत. कृपया पुन्हा प्रयत्न करा.',
  e01OfflineErr: 'तुम्ही ऑफलाइन आहात. माहिती पाहण्यासाठी किंवा जतन करण्यासाठी इंटरनेट सुरू करा.',
  e01YesLabel: 'होय',
  e01NoLabel: 'नाही',
  e01SelectPlaceholder: 'पर्याय निवडा',
  e01ClearAnswerBtn: 'साफ करा',
  e01RangeHint: '{min} ते {max} मधील पूर्णांक',
  e01IntegerHint: 'पूर्णांक लिहा',
  e01RangeErr: 'कृपया {min} ते {max} मधील पूर्णांक लिहा.',
  e01IntegerErr: 'कृपया वैध पूर्णांक लिहा.',
  e01EnumErr: 'कृपया दिलेल्या पर्यायांपैकी एक निवडा.',
  e01ServerInvalidFieldErr: 'हे उत्तर स्वीकारले गेले नाही. कृपया तपासून पुन्हा प्रयत्न करा.',
  e01ServerMissingFieldErr: 'ही माहिती अजून अपूर्ण आहे.',
  e01UnsupportedFieldNote: 'हा प्रश्न प्रकार या ॲप आवृत्तीत समर्थित नाही.',
  e01FixErrorsErr: 'जतन करण्यापूर्वी कृपया दर्शविलेल्या चुका सुधारा.',
  e01EmptySubmitHint: 'जतन करण्यापूर्वी किमान एक माहिती भरा.',
  e01SaveBtn: 'माहिती जतन करा',
  e01SavingBtn: 'जतन होत आहे...',
  e01SavedCompleteMsg: 'धन्यवाद. तुमची अतिरिक्त माहिती यशस्वीरित्या जतन झाली.',
  e01PartialMissingMsg: 'दिलेली माहिती जतन झाली, परंतु काही आवश्यक तपशील अजून बाकी आहेत.',
  e01PartialInvalidMsg: 'काही उत्तरे स्वीकारण्यासाठी सुधारणा आवश्यक आहे.',
  e01UnauthorizedErr: 'या तिकिटासाठी तुमचे ॲक्सेस टोकन स्वीकारले गेले नाही.',
  e01TicketNotFoundErr: 'हे तिकीट सर्व्हरवर सापडले नाही.',
  e01ConflictErr: 'हे तिकीट सर्व्हरवर बदलले आहे. कृपया रिफ्रेश करून पुन्हा प्रयत्न करा.',
  e01ValidationErr: 'कृपया भरलेला तपशील तपासून पुन्हा प्रयत्न करा.',
  e01InterruptedErr: 'जतन करताना कनेक्शन तुटले. तुमची उत्तरे येथे सुरक्षित आहेत.',
  e01SaveFailedErr: 'सध्या माहिती जतन करता आली नाही. तुमची उत्तरे सुरक्षित ठेवली आहेत.',
  e01DiscardTitle: 'अजतन माहिती काढायची का?',
  e01DiscardDesc: 'तुम्ही भरलेली माहिती अजून जतन झालेली नाही. संपादन सुरू ठेवायचे की काढून टाकायची?',
  e01DiscardConfirm: 'माहिती काढा',
  mediaTitle: 'फोटो आणि व्हिडिओ (ऐच्छिक)',
  mediaHelper: 'समस्या दाखवा. जास्तीत जास्त 5 फाइल्स, प्रत्येकी 10 MB. व्हिडिओ 30 सेकंदांपेक्षा कमी ठेवा.',
  mediaTakePhoto: 'फोटो काढा',
  mediaRecordVideo: 'व्हिडिओ रेकॉर्ड करा',
  mediaChooseFile: 'फोनमधून निवडा',
  mediaRemove: 'काढून टाका',
  mediaPhotoLabel: 'फोटो',
  mediaVideoLabel: 'व्हिडिओ',
  mediaPreparing: 'तुमची फाइल तयार होत आहे…',
  mediaErrTooLarge: 'ही फाइल 10 MB पेक्षा मोठी आहे. लहान व्हिडिओ रेकॉर्ड करा किंवा लहान फाइल निवडा.',
  mediaErrUnsupported: 'हा फाइल प्रकार चालत नाही. JPG, PNG किंवा WebP फोटो, अथवा MP4, MOV किंवा WebM व्हिडिओ वापरा.',
  mediaErrCamera: 'कॅमेरा उघडता आला नाही. तुम्ही फोनमधून फाइल निवडू शकता.',
  mediaErrProcessing: 'हा व्हिडिओ तयार करता आला नाही. कृपया पुन्हा रेकॉर्ड करा.',
  mediaErrLimit: 'एका वेळी जास्तीत जास्त 5 फोटो किंवा व्हिडिओ जोडता येतात.',
  mediaOfflineNote: 'ऑफलाइन असताना फोटो आणि व्हिडिओ जतन करता येत नाहीत. तक्रार पाठवल्यानंतर ते माझी तिकिटे मधून जोडा.',
  mediaAddLaterNote: 'तुमचे फोटो आणि व्हिडिओ पाठवले गेले नाहीत. हे तिकीट माझी तिकिटे मध्ये उघडल्यावर ते जोडा.',
  mediaSendBtn: 'फोटो आणि व्हिडिओ पाठवा',
  mediaWaiting: 'पाठवण्याची प्रतीक्षा',
  mediaUploading: 'पाठवत आहे…',
  mediaSent: 'पाठवले',
  mediaRetryBtn: 'पुन्हा प्रयत्न करा',
  mediaFailNetwork: 'पाठवले गेले नाही. इंटरनेट कनेक्शन तपासून पुन्हा प्रयत्न करा.',
  mediaFailServer: 'सर्व्हरमधील अडचणीमुळे पाठवले गेले नाही. पुन्हा प्रयत्न करा.',
  mediaFailRejected: 'सर्व्हरने ही फाइल स्वीकारली नाही.',
  mediaFailUnauthorized: 'पाठवले गेले नाही. या फोनवर हे तिकीट पडताळता आले नाही.',
  mediaFailNotSupported: 'हा सर्व्हर अजून फोटो किंवा व्हिडिओ स्वीकारत नाही.',
  mediaSavedTitle: 'या तिकिटावरील फोटो आणि व्हिडिओ',
  mediaShowVideo: 'व्हिडिओ पहा',
  mediaLoadErr: 'हे लोड करता आले नाही. कनेक्शन तपासा आणि पुन्हा प्रयत्न करा.',
  callCta: 'वाणीला कॉल करा',
  callCtaDesc: 'आमच्या AI सहाय्यकाशी बोला आणि तक्रार नोंदवा',
  callTitle: 'वाणीला कॉल करा',
  callIntro: 'वाणी ही AI सहाय्यक आहे. मराठी, हिंदी, इंग्रजी किंवा मिश्र भाषेत बोला.',
  callPrivacy: 'कॉलदरम्यान तुमचा आवाज Google च्या AI सेवेकडे जातो. आधार, पॅन, बँक तपशील किंवा OTP सांगू नका.',
  callFilesNote: 'तुम्ही हो म्हटल्यावर वाणी तुमची तक्रार नोंदवते आणि ती माझ्या तक्रारींमध्ये दिसते.',
  callStart: 'कॉल सुरू करा',
  callAgain: 'पुन्हा कॉल करा',
  callEnd: 'कॉल संपवा',
  callMute: 'माइक बंद करा',
  callUnmute: 'माइक सुरू करा',
  callConnecting: 'रिंग वाजत आहे…',
  callLive: 'वाणी ऐकत आहे',
  callMuted: 'तुमचा माइक बंद आहे',
  callEnded: 'कॉल संपला',
  callYou: 'तुम्ही',
  callTranscript: 'संभाषण',
  callFiled: 'तक्रार नोंदवली',
  callFiledDesc: 'ती या फोनवर माझ्या तक्रारींमध्ये जतन केली आहे.',
  callOpenTicket: 'तक्रार पहा',
  callUncertain: 'तुमची तक्रार नोंदवली गेली की नाही हे समजले नाही',
  callUncertainDesc: 'प्रलंबित तक्रारी उघडून तपासा. ती पुन्हा नोंदवू नका.',
  callRecover: 'तक्रार नोंदवली, पण या फोनवर अजून उघडता येत नाही',
  callRecoverDesc: 'प्रवेश मिळवण्यासाठी प्रलंबित तक्रारी उघडा.',
  callOpenPending: 'प्रलंबित तक्रारी उघडा',
  callErrMic: 'मायक्रोफोनची परवानगी बंद आहे. वाणीला कॉल करण्यासाठी सेटिंग्जमध्ये ती द्या.',
  callErrMicUnavailable: 'मायक्रोफोन वापरता आला नाही. तो वापरणारी इतर अ‍ॅप्स बंद करून पुन्हा प्रयत्न करा.',
  callErrSession: 'वाणीशी संपर्क झाला नाही. पुन्हा प्रयत्न करा किंवा तक्रार लिहा.',
  callErrLost: 'कॉल तुटला.',
  callOffline: 'वाणीला कॉल करण्यासाठी इंटरनेट हवे.',
  callRole: 'AI सहाय्यक',
  callSpeaker: 'स्पीकर',
  callAudio: 'ऑडिओ',
  callCaptions: 'मजकूर',
  callCaptionsEmpty: 'तुमचे बोलणे येथे दिसेल.',
  callClose: 'बंद करा',
  callRouteEarpiece: 'फोन',
  callRouteWired: 'वायर्ड हेडफोन',
  callRouteBluetooth: 'ब्लूटूथ',
  callRouteHint: 'ब्लूटूथ वापरण्यासाठी फोनच्या सेटिंग्जमध्ये हेडफोन जोडा. मग ते येथे दिसतील.',
  callRouteFailed: 'आवाज बदलता आला नाही. पुन्हा प्रयत्न करा.',
  mediaDeleteTitle: 'हे तक्रारीतून काढायचे?',
  mediaDeleteDesc: 'अधिकाऱ्यांना हे यापुढे दिसणार नाही. ही क्रिया मागे घेता येणार नाही.',
  mediaDeleteErr: 'हे काढता आले नाही. पुन्हा प्रयत्न करा.',
};

const HI: CitizenStrings = {
  appName: 'AXIOM ZERO',
  navHome: 'होम',
  navNewComplaint: 'नई शिकायत',
  navMyTickets: 'मेरी शिकायतें',
  navMore: 'अधिक',
  heroTitleStart: 'आपकी आवाज़.',
  heroTitleHighlight: 'हमारी प्राथमिकता.',
  heroSubtitle: 'नागरिक समस्या आसानी से दर्ज करें और इसी डिवाइस पर स्थिति देखें।',
  speakCta: 'अपनी शिकायत बोलें',
  typeCta: 'अपनी शिकायत लिखें',
  trackTitle: 'शिकायत की स्थिति देखें',
  trackSubtitle: 'इस डिवाइस पर सहेजी गई शिकायतें देखें',
  recentActivity: 'हाल की शिकायतें',
  viewAll: 'सभी देखें',
  privacyLine: 'प्रक्रिया से पहले पाठ और ऑडियो संदेशों से व्यक्तिगत जानकारी जांची जाती है।',
  offlineTitle: 'इंटरनेट कनेक्शन नहीं है',
  offlineMessage: 'आप ऑफलाइन हैं। सहेजी गई शिकायतें कनेक्शन आने पर आपके द्वारा भेजे जाने तक इस डिवाइस पर सुरक्षित रहती हैं।',
  offlineMessageMemory: 'ऐप खुला रहने तक आपका मसौदा इसी स्क्रीन पर रहेगा।',
  emptyTicketsTitle: 'अभी कोई शिकायत सहेजी नहीं गई है',
  emptyTicketsDesc: 'इस डिवाइस से दर्ज की गई शिकायतें यहाँ दिखाई देंगी।',
  emptyTicketsAction: 'नई शिकायत',
  composeTitle: 'नई शिकायत',
  anyLanguageHint: 'किसी भी भाषा में लिखें या बोलें। अनुवाद अपने आप हो जाता है।',
  tabVoice: 'आवाज़',
  tabText: 'लिखें',
  voiceIdleTitle: 'अपनी शिकायत बोलें',
  voiceIdleSubtitle: 'अधिकतम २ मिनट। शुरू करने के लिए रिकॉर्ड दबाएं।',
  voiceRecordBtn: 'रिकॉर्ड',
  voiceRecordingLabel: 'रिकॉर्डिंग जारी है...',
  voiceRecordingHint: 'बताएँ कि क्या हुआ और पास में कौन सी जगह है।',
  aiEstimateLabel: 'एआई का अनुमान',
  voiceStopBtn: 'रोकें',
  voiceReadyTitle: 'वॉइस नोट तैयार है',
  voicePlayAria: 'रिकॉर्डिंग सुनें',
  voicePauseAria: 'रिकॉर्डिंग रोकें',
  voiceDeleteAria: 'रिकॉर्डिंग हटाएं',
  voiceReRecordBtn: 'फिर से रिकॉर्ड करें',
  voiceLocalOnlyNote: 'जब तक आप ट्रांसक्राइब नहीं दबाते, यह रिकॉर्डिंग केवल इस डिवाइस पर अस्थायी रूप से रहती है।',
  voiceRetainedAfterFailureNote: 'दोबारा कोशिश के लिए आपकी रिकॉर्डिंग इस डिवाइस पर अभी सुरक्षित है।',
  voiceRetainedAfterSuccessNote: 'हटाने या बदलने तक ऑडियो इस डिवाइस पर अस्थायी रूप से रहता है।',
  voiceOrUploadLabel: 'या ऑडियो फ़ाइल चुनें',
  voiceReplaceAudioLabel: 'दूसरी ऑडियो फ़ाइल चुनें',
  voiceRetranscribeBtn: 'फिर से ट्रांसक्राइब करें',
  voiceRetranscribeConfirmTitle: 'अपने सुधार हटाएं?',
  voiceRetranscribeConfirmDesc: 'आपने पहचाना गया पाठ सुधारा है। दोबारा ट्रांसक्राइब करने से वे सुधार बदल जाएंगे।',
  voiceRetranscribeConfirmBtn: 'फिर से ट्रांसक्राइब करें',
  voiceKeepEditedTranscriptBtn: 'मेरे सुधार रखें',
  voiceChooseAudioLabel: 'ऑडियो फ़ाइल चुनें',
  voiceFileHelper: 'MP3, M4A, WAV, OGG, या WebM · अधिकतम\u00A010\u00A0MB',
  voiceTranscribeBtn: 'आवाज़ को पाठ में बदलें',
  voiceTranscribingLabel: 'आपकी आवाज़ को पाठ में बदला जा रहा है...',
  voiceCancelBtn: 'रद्द करें',
  voiceRetryBtn: 'फिर से टेक्स्ट बनाएँ',
  voiceMicRationaleTitle: 'माइक्रोफ़ोन अनुमति आवश्यक है',
  voiceMicRationaleDesc: 'AXIOM ZERO केवल शिकायत रिकॉर्ड करते समय माइक्रोफ़ोन का उपयोग करता है।',
  voiceAllowMicBtn: 'माइक्रोफ़ोन की अनुमति दें',
  voiceMicDeniedTitle: 'माइक्रोफ़ोन अनुमति अस्वीकृत',
  voiceMicDeniedDesc: 'रिकॉर्ड करने के लिए अनुमति दें, या ऑडियो फ़ाइल चुनें अथवा लिखें।',
  voiceMicPermDeniedDesc: 'सेटिंग्स में माइक्रोफ़ोन अनुमति बंद है। चालू करने के लिए सेटिंग्स खोलें या शिकायत लिखें।',
  voiceOpenSettingsBtn: 'सेटिंग्स खोलें',
  voiceMicUnavailableErr: 'माइक्रोफ़ोन अभी उपलब्ध नहीं है। ऑडियो फ़ाइल चुनें या लिखकर शिकायत दर्ज करें।',
  voiceEmptyErr: 'रिकॉर्डिंग खाली या बहुत छोटी थी। कृपया फिर से प्रयास करें।',
  voiceInterruptedNote: 'ऐप रुकने या बाधा आने से रिकॉर्डिंग अपने आप बंद हो गई।',
  voiceMaxDurationNote: 'अधिकतम २ मिनट की सीमा पूरी हुई। अब आप इसे सुनकर पाठ में बदल सकते हैं।',
  voiceUnsupportedFileErr: 'असमर्थित ऑडियो प्रकार। कृपया MP3, M4A, WAV, OGG, या WebM चुनें।',
  voiceTooLargeFileErr: 'यह ऑडियो फ़ाइल 10 MB से बड़ी है। कृपया छोटी फ़ाइल चुनें।',
  voiceTranscribeOfflineErr: 'इंटरनेट नहीं है। कनेक्शन आने पर पुनः प्रयास के लिए रिकॉर्डिंग सुरक्षित है।',
  voiceTranscribeTimeoutErr: 'रूपांतरण में अधिक समय लगा। आपकी रिकॉर्डिंग सुरक्षित है — कृपया फिर से प्रयास करें।',
  voiceTranscribeUnavailableErr: 'सर्वर पर आवाज़ रूपांतरण अभी उपलब्ध नहीं है। रिकॉर्डिंग रखें या लिखें।',
  voiceTranscribeIncompleteErr: 'वॉइस नोट अस्पष्ट या बहुत लंबा था। कृपया छोटा नोट रिकॉर्ड करें या लिखें।',
  voiceTranscribeRateLimitErr: 'अभी बहुत अनुरोध आ रहे हैं। कृपया थोड़ी देर बाद प्रयास करें।',
  voiceTranscribeFailedErr: 'अभी रूपांतरण नहीं हो सका। आपकी रिकॉर्डिंग इस डिवाइस पर सुरक्षित है।',
  voiceTranscriptHeading: 'पाठ जांचें',
  voiceTranscriptLabel: 'पहचाना गया शिकायत पाठ',
  voiceNormalizedLabel: 'अंग्रेज़ी सारांश',
  voiceUseTranscriptBtn: 'यह पाठ शिकायत में उपयोग करें',
  voiceContinueToReviewBtn: 'समीक्षा के लिए आगे बढ़ें',
  voiceEditInTextBtn: 'पाठ में संपादित करें',
  voiceReplaceDialogTitle: 'लिखा हुआ पाठ बदलें?',
  voiceReplaceDialogDesc: 'आप पहले ही पाठ लिख चुके हैं। क्या इसे नए पाठ से बदलना चाहते हैं या पुराना रखना चाहते हैं?',
  voiceReplaceConfirmBtn: 'नया पाठ रखें',
  voiceKeepTypedBtn: 'मेरा लिखा पाठ रखें',
  voiceDraftAppliedNote: 'पाठ आपकी शिकायत में जोड़ दिया गया है। आगे बढ़ने से पहले आप इसे बदल सकते हैं।',
  voiceNoAutoSubmitNote: 'कोई भी शिकायत अपने आप भेजी नहीं जाती। आप जांचकर ही आगे बढ़ेंगे।',
  switchToText: 'शिकायत लिखें',
  preparingReviewLabel: 'समीक्षा के लिए शिकायत तैयार हो रही है...',
  intakeFallbackNote: 'स्वचालित सारांश अभी उपलब्ध नहीं है। आप नीचे अपनी शिकायत सीधे जांचकर सुधार सकते हैं।',
  reviewTitle: 'शिकायत जांचें',
  reviewOriginalLabel: 'मूल शिकायत',
  reviewNormalizedLabel: 'जमा किया जाने वाला पाठ',
  reviewNormalizedHint: 'कृपया जमा करने से पहले विवरण जांचकर सुधार लें।',
  reviewSummaryLabel: 'सारांश',
  reviewSummaryEditedNote: 'जमा करते समय आपके सुधारों के अनुसार सारांश अपडेट हो जाएगा।',
  reviewTalukaLabel: 'तालुका (वैकल्पिक)',
  reviewTalukaPlaceholder: 'उदा. हवेली, पुणे',
  reviewLocalityLabel: 'क्षेत्र या पहचान (वैकल्पिक)',
  reviewLocalityPlaceholder: 'उदा. स्टेशन रोड',
  reviewMissingTitle: 'कुछ उपयोगी जानकारी अधूरी है',
  reviewMissingLocation: 'क्षेत्र या पहचान जोड़ने से विभाग को समस्या जल्दी मिलती है।',
  reviewMissingTranslation: 'स्वचालित अनुवाद उपलब्ध नहीं था। कृपया जमा करने से पहले पाठ जांच लें।',
  reviewMissingGeneric: 'कृपया जांच लें कि शिकायत में कोई ज़रूरी विवरण छूटा तो नहीं है।',
  reviewEditComplaintBtn: 'शिकायत बदलें',
  reviewSubmitBtn: 'शिकायत जमा करें',
  reviewSubmittingBtn: 'शिकायत भेजी जा रही है...',
  reviewSubmitOfflineErr: 'इंटरनेट कनेक्शन नहीं है। शिकायत भेजी नहीं गई और आपका मसौदा सुरक्षित है।',
  reviewSubmitUnreachableErr: 'सेवा से संपर्क नहीं हो सका। शिकायत भेजी नहीं गई और आपका मसौदा सुरक्षित है। कृपया फिर से प्रयास करें।',
  reviewSubmitTimeoutErr: 'समय पर जवाब नहीं मिला। हो सकता है आपकी शिकायत दर्ज हो गई हो। दोबारा भेजने से पहले मेरी शिकायतें जांचें।',
  reviewSubmitValidationErr: 'कृपया पाठ और स्थान विवरण जांचें और फिर प्रयास करें।',
  reviewSubmitConflictErr: 'यह अनुरोध पिछले अनुरोध से टकराया। कृपया विवरण जांच लें।',
  reviewSubmitRateLimitErr: 'अभी बहुत अनुरोध आ रहे हैं। कृपया थोड़ी देर बाद प्रयास करें।',
  reviewSubmitServerErr: 'सेवा अभी उपलब्ध नहीं है। आपका मसौदा सुरक्षित है।',
  reviewSubmitRetrySameBtn: 'सुरक्षित रूप से पुनः प्रयास करें',
  reviewDirectFallbackNote: 'आपका मूल पाठ नीचे समीक्षा के लिए तैयार है।',
  reviewBackDialogTitle: 'क्या आप बदलाव रखना चाहते हैं?',
  reviewBackDialogDesc: 'पीछे जाने पर आपका शिकायत पाठ सुरक्षित रहेगा। समीक्षा पर रहें या संपादन पर जाएं?',
  reviewKeepReviewingBtn: 'समीक्षा पर रहें',
  reviewDiscardEditsBtn: 'संपादन पर जाएं',
  resultTitle: 'शिकायत दर्ज हो गई',
  resultReplayedTitle: 'शिकायत पहले ही प्राप्त हुई थी',
  resultSubtitle: 'आपकी शिकायत सफलतापूर्वक दर्ज हो गई है।',
  resultReplayedSubtitle: 'यह शिकायत पहले ही प्राप्त हो चुकी है। कोई डुप्लिकेट नहीं बनाया गया।',
  resultTicketIdLabel: 'टिकट नंबर',
  resultStatusLabel: 'वर्तमान स्थिति',
  resultCategoryLabel: 'श्रेणी',
  resultDepartmentLabel: 'विभाग',
  resultExpectedLabel: 'अपेक्षित समाधान',
  resultResponseLabel: 'अपडेट',
  resultManualReviewNote: 'अधिकारी आपकी शिकायत की समीक्षा करके सही विभाग को सौंपेंगे।',
  resultStorageWarningTitle: 'कृपया टिकट नंबर सहेजकर रखें',
  resultStorageWarningDesc: 'आपकी शिकायत दर्ज हो गई है, लेकिन इस डिवाइस पर एक्सेस सहेजा नहीं जा सका। कृपया इसे दोबारा जमा न करें।',
  resultViewTicketBtn: 'टिकट देखें',
  resultReturnHomeBtn: 'होम पर लौटें',
  descriptionLabel: 'अपनी शिकायत लिखें',
  descriptionPlaceholder: 'क्या समस्या है और कहाँ है, यहाँ लिखें।',
  descriptionEmptyError: 'कृपया अपनी शिकायत का विवरण लिखें।',
  descriptionTooLongError: 'कृपया शिकायत 2000 अक्षरों के भीतर रखें।',
  areaLabel: 'क्षेत्र या पहचान (वैकल्पिक)',
  areaPlaceholder: 'उदा. स्टेशन रोड',
  continueBtn: 'आगे बढ़ें',
  draftReadyTitle: 'मसौदा जांचा गया',
  draftReadyMessage:
    'आपका पाठ तैयार है। अंतिम समीक्षा और सबमिशन जल्द उपलब्ध होगा। अभी शिकायत भेजी नहीं गई है।',
  draftSavedSecurely: 'मसौदा इस डिवाइस पर सुरक्षित रूप से सहेजा गया है।',
  draftMemoryOnlyNote: 'अस्थायी मोड: ऐप बंद करने पर मसौदा हट जाएगा।',
  clearDraftBtn: 'मसौदा हटाएं',
  discardTitle: 'अभेजी शिकायत',
  discardDesc: 'आपने यह शिकायत अभी नहीं भेजी है। क्या आप लिखना जारी रखना चाहते हैं, इसे सहेजना चाहते हैं, या हटाना चाहते हैं?',
  discardConfirm: 'हटाएं',
  continueEditing: 'लिखना जारी रखें',
  saveAndLeave: 'सहेजें और पीछे जाएं',
  ticketsTitle: 'मेरी शिकायतें',
  ticketsInfoNote:
    'इस डिवाइस पर सहेजी गई शिकायतें दिखाई जा रही हैं।',
  ticketsSearchPlaceholder: 'शिकायतें खोजें',
  ticketsFilterAll: 'सभी',
  ticketsFilterActive: 'प्रगति पर',
  ticketsFilterConfirm: 'पुष्टि बाकी',
  ticketsFilterResolved: 'समाधानित',
  ticketsFilterClosed: 'बंद',
  ticketsNoMatchesTitle: 'कोई मेल खाने वाली शिकायत नहीं',
  ticketsNoMatchesDesc: 'दूसरा खोज शब्द या स्थिति फ़िल्टर आज़माएं।',
  ticketsRefreshBtn: 'रिफ्रेश',
  ticketsLoadOlderBtn: 'पुरानी शिकायतें देखें',
  ticketsLastUpdatePrefix: 'ताज़ा अपडेट',
  lookupOpenBtn: 'टिकट नंबर से खोजें',
  lookupTitle: 'अन्य शिकायत खोजें',
  lookupDesc: 'टिकट नंबर और निजी एक्सेस टोकन दोनों दर्ज करें। केवल नंबर से शिकायत नहीं खुलती।',
  lookupIdLabel: 'टिकट नंबर',
  lookupIdPlaceholder: 'उदा. GRV-00804',
  lookupTokenLabel: 'एक्सेस टोकन',
  lookupTokenPlaceholder: 'अपना निजी टोकन दर्ज करें',
  lookupSubmitBtn: 'टिकट खोजें',
  lookupInvalidInputErr: 'कृपया टिकट नंबर और एक्सेस टोकन दोनों दर्ज करें।',
  lookupUnauthorizedErr: 'इस टिकट नंबर के लिए यह एक्सेस टोकन स्वीकार नहीं किया गया।',
  lookupNotFoundErr: 'इस नंबर का कोई टिकट नहीं मिला।',
  lookupSuccessNote: 'टिकट लोड हो गया और इस डिवाइस पर सहेजा गया।',
  detailTitle: 'टिकट विवरण',
  detailCopyIdLabel: 'कॉपी करें',
  detailCopiedMsg: 'टिकट नंबर कॉपी हो गया',
  detailDescriptionLabel: 'शिकायत',
  detailLocationLabel: 'स्थान',
  detailPriorityLabel: 'प्राथमिकता',
  detailSubmittedLabel: 'दर्ज तिथि',
  detailActivityTitle: 'गतिविधि',
  detailNoActionsNote: 'अभी आपकी ओर से किसी कार्रवाई की आवश्यकता नहीं है। अधिकारी द्वारा अपडेट होने पर विकल्प यहाँ दिखेंगे।',
  detailActionsUnavailableNote: 'उपलब्ध कार्रवाइयों की पुष्टि नहीं हो सकी। बदलाव से पहले रिफ्रेश करें।',
  detailConfirmBtn: 'समाधान की पुष्टि करें',
  detailDisputeBtn: 'शिकायत फिर खोलें',
  detailReopenBtn: 'शिकायत फिर खोलें',
  detailConfirmDialogTitle: 'समाधान की पुष्टि करें?',
  detailConfirmDialogDesc: 'इससे आपकी शिकायत बंद हो जाएगी। समस्या लौटने पर आप इसे बाद में फिर खोल सकते हैं।',
  detailConfirmActionBtn: 'हाँ, पुष्टि करें',
  detailDisputeSheetTitle: 'समाधान पर आपत्ति दर्ज करें',
  detailReopenSheetTitle: 'शिकायत फिर खोलें',
  detailDisputeReasonLabel: 'बताएं कि क्या अभी भी अनसुलझा है',
  detailDisputeReasonPlaceholder: 'बची हुई समस्या संक्षेप में लिखें।',
  detailDisputeEmptyErr: 'कृपया भेजने से पहले एक छोटा कारण लिखें।',
  detailDisputeSubmitBtn: 'प्रतिक्रिया भेजें',
  detailActionSuccessConfirm: 'धन्यवाद। आपकी शिकायत अब बंद हो गई है।',
  detailActionSuccessDispute: 'आपकी शिकायत फिर से समीक्षा के लिए खोल दी गई है।',
  detailActionConflictErr: 'सर्वर पर इस टिकट की स्थिति बदल चुकी है। अब ताज़ा स्थिति दिखाई जा रही है।',
  detailActionAmbiguousErr: 'यह पुष्टि नहीं हो सकी कि आपका अपडेट पूरा हुआ या नहीं। हमने ताज़ा स्थिति लोड कर दी है।',
  detailActionFailedErr: 'अभी यह टिकट अपडेट नहीं हो सका। कृपया फिर प्रयास करें।',
  detailResolutionQuestion: 'क्या आपकी समस्या हल हो गई है?',
  detailResolutionYesBtn: 'हाँ, समस्या हल हो गई',
  detailResolutionNoBtn: 'नहीं, अभी भी समस्या है',
  statusSubmitted: 'दर्ज की गई',
  statusInProgress: 'प्रगति पर',
  statusPendingConfirmation: 'आपकी पुष्टि बाकी',
  statusResolved: 'समाधान हुआ',
  statusClosed: 'बंद',
  badgeManualReview: 'अधिकारी समीक्षा',
  priorityLow: 'कम',
  priorityMedium: 'मध्यम',
  priorityHigh: 'उच्च',
  priorityCritical: 'अत्यंत गंभीर',
  pendingRecheckBtn: 'कनेक्शन फिर से जाँचें',
  pendingRecheckDesc: 'हमें जाँचना है कि दोहरी एंट्री रोकी जा सकती है या नहीं। जाँच के दौरान शिकायत नहीं भेजी जाएगी।',
  pendingRecheckReady: 'दोहरी एंट्री रोकने की सुविधा उपलब्ध है। जाँच के दौरान शिकायत नहीं भेजी गई।',
  pendingSendBtn: 'शिकायत भेजें',
  detailRemoveLocalBtn: 'इस डिवाइस से हटाएं',
  detailRemoveLocalTitle: 'सहेजा टिकट हटाएं?',
  detailRemoveLocalDesc: 'यह केवल इस डिवाइस से एक्सेस हटाता है। सर्वर से आपकी शिकायत नहीं हटती। दोबारा देखने के लिए टिकट नंबर और टोकन चाहिए होगा।',
  detailRemoveLocalConfirm: 'डिवाइस से हटाएं',
  timelineSubmitted: 'शिकायत दर्ज हुई',
  timelineAssignedPrefix: 'सौंपा गया विभाग',
  timelineUpdateTitle: 'अपडेट',
  timelineResolutionRecorded: 'समाधान दर्ज हुआ',
  timelineDisputedTitle: 'नागरिक प्रतिक्रिया भेजी गई',
  loadingTickets: 'सहेजी गई शिकायतें लोड हो रही हैं',
  ticketLoadErrorTitle: 'अपडेट नहीं हो सका',
  ticketLoadErrorMsg: 'शिकायतें अपडेट नहीं हो सकीं। कृपया अपना कनेक्शन जांचें और फिर से प्रयास करें।',
  partialTicketLoadMsg: 'कुछ शिकायतें अपडेट नहीं हो सकीं। उपलब्ध ताज़ा जानकारी दिखाई जा रही है।',
  retryBtn: 'फिर से प्रयास करें',
  moreTitle: 'अधिक',
  appLangLabel: 'ऐप की भाषा',
  appLangHelper: 'सिर्फ़ ऐप की भाषा बदलती है। शिकायत किसी भी भाषा में कर सकते हैं।',
  storageSecureLabel: 'इस डिवाइस पर सुरक्षित रूप से सहेजा गया।',
  storageMemoryTitle: 'अस्थायी मेमोरी मोड',
  storageMemoryDesc:
    'इस परिवेश में सुरक्षित स्टोरेज उपलब्ध नहीं है। ऐप बंद होने पर सहेजी गई जानकारी हट जाती है।',
  privacyCardTitle: 'गोपनीयता और सुरक्षा',
  privacyCardDesc: 'जो भी आपका फ़ोन अनलॉक कर सकता है, वह आपकी सहेजी गई शिकायतें देख सकता है। शिकायत देखने के लिए ज़रूरी निजी जानकारी किसी को न दें।',
  backLabel: 'पीछे जाएं',
  closeLabel: 'बंद करें',
  langSheetTitle: 'ऐप की भाषा',
  expectedResolutionPrefix: 'अपेक्षित समाधान',
  manualReviewLabel: 'अधिकारी आपकी शिकायत की समीक्षा करेंगे',
  pendingTitle: 'लंबित शिकायतें',
  pendingMenuDesc: 'भेजने या एक्सेस बहाल करने के लिए सहेजी गई शिकायतें',
  pendingBannerTitle: 'इस डिवाइस पर लंबित शिकायतें हैं',
  pendingBannerDesc: 'सुरक्षित रूप से भेजने या टिकट एक्सेस बहाल करने के लिए टैप करें।',
  pendingBannerOpenBtn: 'देखें',
  pendingInfoSecure: 'लंबित शिकायतें इस डिवाइस पर सुरक्षित रूप से रखी जाती हैं। कोई भी शिकायत अपने आप नहीं भेजी जाती।',
  pendingInfoMemory: 'अस्थायी मोड: ऐप बंद करने पर लंबित रिकॉर्ड हट जाएंगे।',
  pendingEmptyTitle: 'सब कुछ अद्यतन है',
  pendingEmptyDesc: 'भेजने या बहाल करने के लिए कोई शिकायत लंबित नहीं है।',
  pendingEmptyAction: 'नई शिकायत',
  pendingSavedPrefix: 'सहेजा गया',
  pendingStatusWaiting: 'कनेक्शन की प्रतीक्षा',
  pendingStatusSending: 'भेजा जा रहा है',
  pendingStatusUncertain: 'स्थिति की जांच आवश्यक',
  pendingStatusRecovery: 'एक्सेस बहाली आवश्यक',
  pendingStatusConflict: 'समीक्षा आवश्यक',
  pendingDescWaiting: 'इंटरनेट आने पर आपकी शिकायत भेजने के लिए तैयार है।',
  pendingDescSending: 'आपकी शिकायत भेजी जा रही है। कृपया प्रतीक्षा करें।',
  pendingDescUncertain: 'स्पष्ट जवाब नहीं मिला। डुप्लिकेट बनाए बिना सुरक्षित रूप से पुनः प्रयास करें।',
  pendingDescUncertainNoE05: 'यह पुष्टि नहीं हो सकी कि शिकायत प्राप्त हुई या नहीं। दोबारा भेजने से पहले मेरी शिकायतें जांचें।',
  pendingDescRecovery: 'आपकी शिकायत दर्ज हो चुकी है। इस डिवाइस पर एक्सेस सुरक्षित रूप से बहाल किया जा सकता है।',
  pendingDescConflict: 'यह विवरण पिछले अनुरोध से टकराया। नई शिकायत शुरू करने से पहले मेरी शिकायतें जांचें।',
  pendingQueuedNoticeTitle: 'बाद में भेजने के लिए सहेजा गया',
  pendingQueuedNoticeDesc: 'आप ऑफलाइन हैं, इसलिए शिकायत सुरक्षित सहेजी गई है। कनेक्शन आने पर भेजें।',
  pendingErrInvalidNonce: 'इस शिकायत का सत्यापन नहीं हो सका। यह अपने आप दोबारा नहीं भेजी जाएगी।',
  pendingErrE05Disabled: 'इस सर्वर पर सुरक्षित पुनः प्रयास और बहाली अभी बंद है। दोबारा भेजने से पहले मेरी शिकायतें जांचें।',
  pendingErrUnverified: 'यह पुष्टि नहीं हो सकी कि यह सर्वर डुप्लिकेट शिकायतें रोकता है या नहीं। फिर से प्रयास करने से पहले मेरी शिकायतें जांचें।',
  pendingErrOriginUnprotected: 'यह शिकायत पहली बार भेजते समय डुप्लिकेट सुरक्षा की पुष्टि नहीं हुई थी, इसलिए इसे सुरक्षित रूप से दोबारा नहीं भेजा जा सकता। कृपया दोबारा जमा करने से पहले मेरी शिकायतें जांचें।',
  pendingErrUnavailable: 'बहाली सेवा अस्थायी रूप से उपलब्ध नहीं है। कृपया बाद में प्रयास करें।',
  pendingErrInterrupted: 'अनुरोध के दौरान कनेक्शन टूट गया। आपका सहेजा विवरण सुरक्षित है।',
  pendingErrStorageFailed: 'इस डिवाइस पर टिकट एक्सेस सहेजा नहीं जा सका। कृपया नई शिकायत जमा न करें।',
  pendingErrVerifyFailed: 'टिकट एक्सेस की पुष्टि अभी नहीं हो सकी। दोबारा कोशिश के लिए विवरण सुरक्षित है।',
  pendingErrOffline: 'आप ऑफलाइन हैं। कनेक्शन आने पर फिर से प्रयास करें।',
  pendingErrRateLimit: 'अभी बहुत अनुरोध आ रहे हैं। थोड़ी देर बाद प्रयास करें।',
  pendingErrValidation: 'दोबारा प्रयास से पहले शिकायत का विवरण जांचें।',
  pendingRetryBtn: 'सुरक्षित रूप से पुनः प्रयास करें',
  pendingRecoverBtn: 'एक्सेस बहाल करें',
  pendingViewTicketBtn: 'टिकट देखें',
  pendingCheckTicketsBtn: 'मेरी शिकायतें देखें',
  pendingRemoveBtn: 'हटाएं',
  pendingDiscardSafeTitle: 'अभेजी शिकायत हटाएं?',
  pendingDiscardSafeDesc: 'यह शिकायत अभी भेजी नहीं गई है। हटाने पर यह इस डिवाइस से मिट जाएगी।',
  pendingDiscardSafeConfirm: 'शिकायत हटाएं',
  pendingDiscardRiskyTitle: 'रिकवरी रिकॉर्ड हटाएं?',
  pendingDiscardRiskyDesc: 'यह शिकायत पहले से सरकारी सर्वर पर दर्ज हो सकती है। यह रिकॉर्ड हटाने से आप यहाँ एक्सेस बहाल नहीं कर पाएंगे।',
  pendingDiscardRiskyConfirm: 'फिर भी हटाएं',
  pendingSuccessCreated: 'आपकी शिकायत जमा और सहेजी गई।',
  pendingSuccessExisting: 'आपका मौजूदा टिकट एक्सेस मान्य है।',
  pendingSuccessRecovered: 'टिकट एक्सेस बहाल करके सुरक्षित सहेज लिया गया।',
  reviewQueuedOfflineBtn: 'ऑनलाइन होने पर भेजने के लिए सहेजें',
  resultNeedsRecoveryNote: 'यह शिकायत पहले ही दर्ज हो चुकी है। पूरा अपडेट देखने के लिए एक्सेस बहाल करें।',
  resultRecoverAccessBtn: 'एक्सेस बहाल करें',
  e01AddDetailsBtn: 'अतिरिक्त विवरण जोड़ें',
  e01SheetTitle: 'अतिरिक्त विवरण',
  e01LoadingLabel: 'अनुरोधित विवरण लोड हो रहे हैं',
  e01OptionalDetailsNote: 'विभाग की सहायता के लिए आप नीचे वैकल्पिक विवरण जोड़ सकते हैं। पहले से सहेजे गए उत्तर सुरक्षित रहते हैं।',
  e01VerifiedGapsNote: 'आपके पिछले सेव के अनुसार कुछ विवरण अभी भी अधूरे या अमान्य हैं।',
  e01PolicyLabel: 'फ़ॉर्म संस्करण',
  e01NoFieldsNote: 'इस शिकायत के लिए अभी कोई अतिरिक्त विवरण नहीं माँगा गया है।',
  e01DisabledErr: 'इस सर्वर पर अतिरिक्त विवरण फ़ॉर्म अभी बंद हैं।',
  e01UnavailableErr: 'अतिरिक्त विवरण सेवा अस्थायी रूप से उपलब्ध नहीं है। कृपया बाद में प्रयास करें।',
  e01SchemaLoadErr: 'अभी प्रश्न लोड नहीं हो सके। कृपया फिर से प्रयास करें।',
  e01OfflineErr: 'आप ऑफलाइन हैं। विवरण देखने या सहेजने के लिए इंटरनेट चालू करें।',
  e01YesLabel: 'हाँ',
  e01NoLabel: 'नहीं',
  e01SelectPlaceholder: 'एक विकल्प चुनें',
  e01ClearAnswerBtn: 'साफ़ करें',
  e01RangeHint: '{min} से {max} तक पूर्ण संख्या',
  e01IntegerHint: 'एक पूर्ण संख्या लिखें',
  e01RangeErr: 'कृपया {min} से {max} के बीच एक पूर्ण संख्या लिखें।',
  e01IntegerErr: 'कृपया एक मान्य पूर्ण संख्या लिखें।',
  e01EnumErr: 'कृपया दिए गए विकल्पों में से एक चुनें।',
  e01ServerInvalidFieldErr: 'यह उत्तर स्वीकार नहीं किया गया। कृपया जांचकर फिर से प्रयास करें।',
  e01ServerMissingFieldErr: 'यह विवरण अभी भी अधूरा है।',
  e01UnsupportedFieldNote: 'यह प्रश्न प्रकार ऐप के इस संस्करण में समर्थित नहीं है।',
  e01FixErrorsErr: 'सहेजने से पहले कृपया चिह्नित त्रुटियों को सुधारें।',
  e01EmptySubmitHint: 'सहेजने से पहले कम से कम एक विवरण भरें।',
  e01SaveBtn: 'विवरण सहेजें',
  e01SavingBtn: 'सहेजा जा रहा है...',
  e01SavedCompleteMsg: 'धन्यवाद। आपका अतिरिक्त विवरण सहेज लिया गया है।',
  e01PartialMissingMsg: 'आपका भरा विवरण सहेज लिया गया, लेकिन कुछ अनुरोधित विवरण अभी अधूरे हैं।',
  e01PartialInvalidMsg: 'कुछ उत्तर स्वीकार करने के लिए सुधार आवश्यक है।',
  e01UnauthorizedErr: 'इस टिकट के लिए आपका एक्सेस टोकन स्वीकार नहीं किया गया।',
  e01TicketNotFoundErr: 'यह टिकट सर्वर पर नहीं मिला।',
  e01ConflictErr: 'सर्वर पर यह टिकट बदल गया है। कृपया रिफ्रेश करके फिर से प्रयास करें।',
  e01ValidationErr: 'कृपया भरे गए विवरण जांचें और फिर से प्रयास करें।',
  e01InterruptedErr: 'सहेजते समय कनेक्शन टूट गया। आपके उत्तर यहाँ सुरक्षित हैं।',
  e01SaveFailedErr: 'अभी विवरण सहेजा नहीं जा सका। आपके उत्तर सुरक्षित रखे गए हैं।',
  e01DiscardTitle: 'असहेजे विवरण हटाएं?',
  e01DiscardDesc: 'आपने कुछ विवरण भरे हैं जो अभी सहेजे नहीं गए हैं। संपादन जारी रखें या हटाएं?',
  e01DiscardConfirm: 'विवरण हटाएं',
  mediaTitle: 'फ़ोटो और वीडियो (वैकल्पिक)',
  mediaHelper: 'समस्या दिखाएं। अधिकतम 5 फ़ाइलें, हर एक 10 MB तक। वीडियो 30 सेकंड से छोटा रखें।',
  mediaTakePhoto: 'फ़ोटो लें',
  mediaRecordVideo: 'वीडियो रिकॉर्ड करें',
  mediaChooseFile: 'फ़ोन से चुनें',
  mediaRemove: 'हटाएं',
  mediaPhotoLabel: 'फ़ोटो',
  mediaVideoLabel: 'वीडियो',
  mediaPreparing: 'आपकी फ़ाइल तैयार हो रही है…',
  mediaErrTooLarge: 'यह फ़ाइल 10 MB से बड़ी है। छोटा वीडियो रिकॉर्ड करें या छोटी फ़ाइल चुनें।',
  mediaErrUnsupported: 'यह फ़ाइल प्रकार समर्थित नहीं है। JPG, PNG या WebP फ़ोटो, अथवा MP4, MOV या WebM वीडियो चुनें।',
  mediaErrCamera: 'कैमरा नहीं खुल सका। आप फ़ोन से फ़ाइल चुन सकते हैं।',
  mediaErrProcessing: 'यह वीडियो तैयार नहीं हो सका। कृपया फिर से रिकॉर्ड करें।',
  mediaErrLimit: 'एक बार में अधिकतम 5 फ़ोटो या वीडियो जोड़े जा सकते हैं।',
  mediaOfflineNote: 'ऑफ़लाइन रहने पर फ़ोटो और वीडियो सहेजे नहीं जा सकते। शिकायत भेजने के बाद उन्हें मेरे टिकट से जोड़ें।',
  mediaAddLaterNote: 'आपके फ़ोटो और वीडियो नहीं भेजे गए। यह टिकट मेरे टिकट में खुलने पर उन्हें जोड़ें।',
  mediaSendBtn: 'फ़ोटो और वीडियो भेजें',
  mediaWaiting: 'भेजने की प्रतीक्षा',
  mediaUploading: 'भेजा जा रहा है…',
  mediaSent: 'भेज दिया गया',
  mediaRetryBtn: 'फिर से प्रयास करें',
  mediaFailNetwork: 'नहीं भेजा गया। कनेक्शन जांचकर फिर से प्रयास करें।',
  mediaFailServer: 'सर्वर की समस्या के कारण नहीं भेजा गया। फिर से प्रयास करें।',
  mediaFailRejected: 'सर्वर ने यह फ़ाइल स्वीकार नहीं की।',
  mediaFailUnauthorized: 'नहीं भेजा गया। इस फ़ोन पर इस टिकट की पुष्टि नहीं हो सकी।',
  mediaFailNotSupported: 'यह सर्वर अभी फ़ोटो या वीडियो स्वीकार नहीं करता।',
  mediaSavedTitle: 'इस टिकट के फ़ोटो और वीडियो',
  mediaShowVideo: 'वीडियो देखें',
  mediaLoadErr: 'इसे लोड नहीं किया जा सका। कनेक्शन जांचें और फिर से प्रयास करें।',
  callCta: 'वाणी को कॉल करें',
  callCtaDesc: 'हमारी AI सहायक से बात करें और शिकायत दर्ज करें',
  callTitle: 'वाणी को कॉल करें',
  callIntro: 'वाणी एक AI सहायक है। मराठी, हिंदी, अंग्रेज़ी या मिली-जुली भाषा में बोलें।',
  callPrivacy: 'कॉल के दौरान आपकी आवाज़ Google की AI सेवा को जाती है। आधार, पैन, बैंक की जानकारी या OTP न बताएं।',
  callFilesNote: 'आपके हाँ कहने पर वाणी शिकायत दर्ज करती है और वह मेरी शिकायतें में दिखती है।',
  callStart: 'कॉल शुरू करें',
  callAgain: 'फिर से कॉल करें',
  callEnd: 'कॉल समाप्त करें',
  callMute: 'माइक बंद करें',
  callUnmute: 'माइक चालू करें',
  callConnecting: 'घंटी बज रही है…',
  callLive: 'वाणी सुन रही है',
  callMuted: 'आपका माइक बंद है',
  callEnded: 'कॉल समाप्त',
  callYou: 'आप',
  callTranscript: 'बातचीत',
  callFiled: 'शिकायत दर्ज हो गई',
  callFiledDesc: 'यह इस फ़ोन पर मेरी शिकायतें में सहेजी गई है।',
  callOpenTicket: 'शिकायत देखें',
  callUncertain: 'पता नहीं चल पाया कि आपकी शिकायत दर्ज हुई या नहीं',
  callUncertainDesc: 'लंबित शिकायतें खोलकर जांचें। इसे दोबारा दर्ज न करें।',
  callRecover: 'शिकायत दर्ज हो गई, पर इस फ़ोन पर अभी नहीं खुल सकती',
  callRecoverDesc: 'एक्सेस पाने के लिए लंबित शिकायतें खोलें।',
  callOpenPending: 'लंबित शिकायतें खोलें',
  callErrMic: 'माइक्रोफ़ोन की अनुमति बंद है। वाणी को कॉल करने के लिए सेटिंग्स में अनुमति दें।',
  callErrMicUnavailable: 'माइक्रोफ़ोन इस्तेमाल नहीं हो सका। इसे इस्तेमाल कर रहे दूसरे ऐप बंद करके फिर कोशिश करें।',
  callErrSession: 'वाणी से संपर्क नहीं हो सका। फिर कोशिश करें या शिकायत लिखें।',
  callErrLost: 'कॉल कट गई।',
  callOffline: 'वाणी को कॉल करने के लिए इंटरनेट चाहिए।',
  callRole: 'AI सहायक',
  callSpeaker: 'स्पीकर',
  callAudio: 'ऑडियो',
  callCaptions: 'टेक्स्ट',
  callCaptionsEmpty: 'आपकी बातचीत यहाँ दिखेगी।',
  callClose: 'बंद करें',
  callRouteEarpiece: 'फ़ोन',
  callRouteWired: 'वायर्ड हेडफ़ोन',
  callRouteBluetooth: 'ब्लूटूथ',
  callRouteHint: 'ब्लूटूथ के लिए फ़ोन की सेटिंग्स में हेडफ़ोन जोड़ें। फिर वे यहाँ दिखेंगे।',
  callRouteFailed: 'आवाज़ बदली नहीं जा सकी। फिर कोशिश करें।',
  mediaDeleteTitle: 'इसे शिकायत से हटाएं?',
  mediaDeleteDesc: 'अधिकारी इसे अब नहीं देख पाएंगे। इसे वापस नहीं लाया जा सकता।',
  mediaDeleteErr: 'इसे हटाया नहीं जा सका। फिर कोशिश करें।',
};

const DICTS: Record<InterfaceLanguage, CitizenStrings> = {
  en: EN,
  mr: MR,
  hi: HI,
};

export function getCitizenStrings(lang: InterfaceLanguage): CitizenStrings {
  return DICTS[lang];
}

export function isInterfaceLanguage(val: string | null | undefined): val is InterfaceLanguage {
  return val === 'en' || val === 'mr' || val === 'hi';
}

export function localizeLifecycleStatus(rawStatus: string, strings: CitizenStrings): string {
  switch (rawStatus) {
    case 'Submitted':
      return strings.statusSubmitted;
    case 'In Progress':
      return strings.statusInProgress;
    case 'Pending Citizen Confirmation':
      return strings.statusPendingConfirmation;
    case 'Resolved':
      return strings.statusResolved;
    case 'Closed':
      return strings.statusClosed;
    default:
      return strings.statusInProgress;
  }
}

export function localizePriority(rawPriority: string, strings: CitizenStrings): string {
  switch (rawPriority.trim().toUpperCase()) {
    case 'LOW':
      return strings.priorityLow;
    case 'MEDIUM':
    case 'NORMAL':
      return strings.priorityMedium;
    case 'HIGH':
      return strings.priorityHigh;
    case 'CRITICAL':
    case 'URGENT':
      return strings.priorityCritical;
    default:
      return rawPriority;
  }
}

export const INTERFACE_LANGUAGE_OPTIONS = [
  { code: 'en' as const, nativeLabel: 'English' },
  { code: 'mr' as const, nativeLabel: 'मराठी' },
  { code: 'hi' as const, nativeLabel: 'हिन्दी' },
];
