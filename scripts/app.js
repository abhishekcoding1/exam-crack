"use strict";

document.documentElement.classList.add("supports-reveal");

const exams = [
  ["SSC","SSC CGL|SSC CHSL|SSC MTS|SSC GD|SSC CPO|SSC Selection Post","math reasoning english gk"],
  ["Railways","RRB NTPC|RRB Group D|RRB ALP|RRB Technician|RRB JE|RPF Constable|RPF SI","math reasoning science gk"],
  ["Banking","IBPS PO|IBPS Clerk / CSA|IBPS RRB Officer Scale I|IBPS RRB Office Assistant|SBI PO|SBI Clerk|RBI Assistant|RBI Grade B|NABARD Grade A","math reasoning english"],
  ["Civil Services","UPSC Civil Services · CSAT|UPPSC PCS · Aptitude|BPSC CCE · General Studies|MPPSC State Service|RPSC RAS|MPSC State Services|TNPSC Group I|WBPSC WBCS|KPSC KAS|Kerala PSC","math reasoning gk"],
  ["Defence & Police","NDA · GAT Practice|CDS|AFCAT|CAPF AC|Army Agniveer|Air Force Agniveervayu|UP Police Constable|Delhi Police Constable|Bihar Police Constable|Punjab Police Constable","math reasoning english gk science"],
  ["Teaching","CTET|UPTET|REET|KVS PRT|DSSSB Teaching|UGC NET · Paper 1","teaching reasoning"],
  ["IELTS","IELTS Academic","ieltsReading ieltsListening ieltsWriting ieltsSpeaking"],
  ["IELTS","IELTS General Training","ieltsGeneral ieltsListening ieltsWriting ieltsSpeaking"],
  ["IT & Technology","IT & Computer Fundamentals","it"],
  ["Insurance & Other","LIC AAO|NIACL AO|ESIC UDC|EPFO SSA|India Post GDS · General Skills|FCI Assistant Grade III","math reasoning english gk"]
].flatMap(([category,names,topics]) => names.split("|").map(name => ({category,name,topics:topics.split(" ")})));

const topics = {
  math:"Quantitative Aptitude",reasoning:"Reasoning",english:"English",gk:"General Studies",science:"General Science",teaching:"Teaching Aptitude",
  ieltsReading:"IELTS Academic Reading",ieltsGeneral:"IELTS General Training Reading",ieltsListening:"IELTS Listening · transcript",ieltsWriting:"IELTS Writing Skills",ieltsSpeaking:"IELTS Speaking Skills",it:"IT & Computer Fundamentals"
};
const questionLanguages=[
  ["en","English"],["hi","हिन्दी"],["pa","ਪੰਜਾਬੀ"],["hinglish","Hinglish"]
];
const languageTags={en:"en",hi:"hi",pa:"pa",hinglish:"hi-Latn"};
const questionUi={
  en:{language:"Question language",question:"Question",answered:"answered",correct:"Correct answer",your:"Your answer",correctFeedback:"Correct.",reviewFeedback:"Review this one.",checked:(hits,count)=>`${hits} correct / ${count} checked in this session`,check:"Check answer",skip:"Skip",next:"Next question",previous:"Previous",submit:"Submit mock",unanswered:"Unanswered",review:"Review answers"},
  hi:{language:"प्रश्न की भाषा",question:"प्रश्न",answered:"उत्तर दिए",correct:"सही उत्तर",your:"आपका उत्तर",correctFeedback:"सही।",reviewFeedback:"इसे दोबारा देखें।",checked:(hits,count)=>`${hits} सही / ${count} जाँचे गए`,check:"उत्तर जाँचें",skip:"छोड़ें",next:"अगला प्रश्न",previous:"पिछला",submit:"टेस्ट जमा करें",unanswered:"अनुत्तरित",review:"उत्तर समीक्षा"},
  pa:{language:"ਸਵਾਲ ਦੀ ਭਾਸ਼ਾ",question:"ਸਵਾਲ",answered:"ਜਵਾਬ ਦਿੱਤੇ",correct:"ਸਹੀ ਜਵਾਬ",your:"ਤੁਹਾਡਾ ਜਵਾਬ",correctFeedback:"ਸਹੀ।",reviewFeedback:"ਇਸ ਜਵਾਬ ਨੂੰ ਦੁਬਾਰਾ ਵੇਖੋ।",checked:(hits,count)=>`${hits} ਸਹੀ / ${count} ਜਾਂਚੇ`,check:"ਜਵਾਬ ਜਾਂਚੋ",skip:"ਛੱਡੋ",next:"ਅਗਲਾ ਸਵਾਲ",previous:"ਪਿਛਲਾ",submit:"ਟੈਸਟ ਜਮ੍ਹਾਂ ਕਰੋ",unanswered:"ਜਵਾਬ ਨਹੀਂ ਦਿੱਤਾ",review:"ਜਵਾਬਾਂ ਦੀ ਸਮੀਖਿਆ"},
  hinglish:{language:"Question ki language",question:"Question",answered:"answered",correct:"Sahi jawab",your:"Aapka jawab",correctFeedback:"Sahi.",reviewFeedback:"Is question ko dobara dekhein.",checked:(hits,count)=>`${hits} sahi / ${count} checked`,check:"Check answer",skip:"Skip",next:"Next question",previous:"Previous",submit:"Submit mock",unanswered:"Unanswered",review:"Answers ka review"}
};
const localizedTopics={
  hi:{math:"मात्रात्मक योग्यता",reasoning:"तर्कशक्ति",english:"अंग्रेज़ी",gk:"सामान्य अध्ययन",science:"सामान्य विज्ञान",teaching:"शिक्षण अभिरुचि",ieltsReading:"IELTS Academic Reading",ieltsGeneral:"IELTS General Training Reading",ieltsListening:"IELTS Listening · पाठ-आधारित",ieltsWriting:"IELTS Writing Skills",ieltsSpeaking:"IELTS Speaking Skills",it:"IT और कंप्यूटर की मूल बातें"},
  pa:{math:"ਮਾਤਰਾਤਮਕ ਯੋਗਤਾ",reasoning:"ਤਰਕਸ਼ੀਲਤਾ",english:"ਅੰਗਰੇਜ਼ੀ",gk:"ਆਮ ਗਿਆਨ",science:"ਆਮ ਵਿਗਿਆਨ",teaching:"ਅਧਿਆਪਨ ਯੋਗਤਾ",ieltsReading:"IELTS Academic Reading",ieltsGeneral:"IELTS General Training Reading",ieltsListening:"IELTS Listening · ਲਿਖਤੀ transcript",ieltsWriting:"IELTS Writing Skills",ieltsSpeaking:"IELTS Speaking Skills",it:"IT ਅਤੇ ਕੰਪਿਊਟਰ ਦੇ ਬੁਨਿਆਦੀ ਗਿਆਨ"},
  hinglish:{math:"Quantitative Aptitude",reasoning:"Reasoning",english:"English",gk:"General Studies",science:"General Science",teaching:"Teaching Aptitude",ieltsReading:"IELTS Academic Reading",ieltsGeneral:"IELTS General Training Reading",ieltsListening:"IELTS Listening · transcript",ieltsWriting:"IELTS Writing Skills",ieltsSpeaking:"IELTS Speaking Skills",it:"IT & Computer Fundamentals"}
};
const pick = list => list[Math.floor(Math.random()*list.length)];
const rand = (min,max) => min + Math.floor(Math.random()*(max-min+1));
function shuffle(list) {
  const copy = [...list];
  for (let i=copy.length-1;i>0;i--) {
    const j=rand(0,i);
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
const banks = {
  english:[
    ["Choose the synonym of prudent.","Cautious","Reckless|Gloomy|Hasty","A prudent person exercises care and good judgment."],
    ["Choose the antonym of scarce.","Abundant","Rare|Limited|Slight","Scarce means in short supply. Abundant means plentiful."],
    ["Each of the candidates ___ a valid ID.","has","have|having|are having","Each takes a singular verb."],
    ["She has lived here ___ 2020.","since","for|by|during","Use since with a starting point in time."],
    ["Choose the correctly spelled word.","accommodation","acommodation|accomodation|accommadation","Accommodation takes two c’s and two m’s."],
    ["What does ‘at the eleventh hour’ mean?","At the last possible moment","Very early|For eleven hours|At a fixed time","The idiom refers to the latest possible moment."],
    ["Choose the passive form of ‘They approved the proposal.’","The proposal was approved.","The proposal has approved.|The proposal was approving.|They were approved by the proposal.","Use was plus the past participle for a singular subject in the simple past."],
    ["Neither of these solutions ___ suitable.","is","are|be|were being","Neither is treated as singular in this sentence."],
    ["Choose the word closest to diligent.","Hardworking","Indifferent|Hesitant|Careless","Diligent describes someone who works carefully and persistently."]
  ],
  gk:[
    ["Which article abolishes untouchability?","Article 17","Article 14|Article 19|Article 21","Article 17 abolishes untouchability."],
    ["Which body recommends the distribution of certain tax revenues between the Union and states?","Finance Commission","Election Commission|NITI Aayog|Comptroller and Auditor General","The Finance Commission is constituted under Article 280."],
    ["In which year was the Battle of Plassey fought?","1757","1764|1857|1707","Plassey was fought in 1757. The Battle of Buxar followed in 1764."],
    ["Which soil is associated with cotton cultivation in the Deccan Plateau?","Black soil","Laterite soil|Desert soil|Mountain soil","Black soil retains moisture and is suitable for cotton."],
    ["Where did the Dandi March end?","Dandi","Surat|Champaran|Wardha","The march ended at the coastal village of Dandi."],
    ["Which house of Parliament can a Money Bill be introduced in?","Lok Sabha","Rajya Sabha|Either house|A joint sitting","A Money Bill is introduced in the Lok Sabha."],
    ["Which river flows through a rift valley and drains into the Arabian Sea?","Narmada","Godavari|Mahanadi|Kaveri","The Narmada flows west through a rift valley."],
    ["Which schedule lists the languages recognised by the Constitution?","Eighth Schedule","Fifth Schedule|Seventh Schedule|Tenth Schedule","The Eighth Schedule lists the recognised languages."]
  ],
  science:[
    ["Which organelle is the main site of aerobic ATP production in a human cell?","Mitochondrion","Golgi apparatus|Ribosome|Lysosome","Mitochondria produce ATP through oxidative phosphorylation."],
    ["What is the SI unit of electrical resistance?","Ohm","Volt|Ampere|Joule","The ohm measures resistance."],
    ["What gas do plants release during photosynthesis?","Oxygen","Nitrogen|Hydrogen|Methane","Splitting water during the light reactions releases oxygen."],
    ["Which lens corrects myopia?","Concave lens","Convex lens|Bifocal lens only|Plane glass","A concave lens diverges incoming light so the image focuses on the retina."],
    ["Which blood cells primarily transport oxygen?","Red blood cells","Platelets|Neutrophils|Lymphocytes","Haemoglobin in red blood cells binds oxygen."],
    ["What is the pH of pure water at 25°C?","7","1|5|14","Pure water is neutral at 25°C and has a pH of 7."]
  ],
  teaching:[
    ["Which assessment helps a teacher adapt instruction while students are still learning?","Formative assessment","Final certification|Entrance screening|Annual grading","Formative assessment provides evidence for immediate instructional changes."],
    ["What is scaffolding in teaching?","Temporary support that is gradually withdrawn","Identical homework for everyone|A final exam score|Memorising without feedback","Scaffolding helps learners work toward independence."],
    ["What is a practical way to make a reading task accessible to a student with low vision?","Offer a large-print or accessible digital copy","Remove the learning objective|Ask another student to take the test|Require smaller handwriting","An accessible format gives the learner access to the same reading task."],
    ["What makes feedback actionable?","It identifies a specific next step","It gives a rank only|It uses a generic compliment|It arrives after the course ends","A specific next step tells the learner how to improve."],
    ["What does a rubric communicate to learners?","Criteria and performance levels","Only the deadline|The class attendance list|The order of chapters","A rubric describes what is assessed and what different levels look like."],
    ["What is the purpose of a diagnostic assessment?","Identify prior knowledge and learning gaps","Assign a final grade|Rank schools|Track daily attendance","Diagnostic evidence helps plan instruction around existing knowledge and gaps."]
  ],
  ieltsReading:[
    ["Passage: 'The city library opened a quiet study room in 2022. Because demand grew, it now stays open two hours later during exam season.' Why did the library extend its hours?","More students needed study space","It moved to a new building|It reduced its book collection|It closed during exam season","The passage directly links higher demand during exams with later opening hours."],
    ["Passage: 'Some urban gardens grow vegetables on rooftops. This makes use of otherwise unused space, although gardeners must plan for wind and limited water.' What challenge is mentioned?","Managing wind and water","Finding unused rooftops|Transporting vegetables overseas|Reducing city population","The passage names wind and limited water as planning challenges."],
    ["Passage: 'A four-month trial of flexible start times showed no change in total hours worked. Staff reported fewer late arrivals.' Which statement is supported?","Flexible starts reduced late arrivals during the trial","Employees worked fewer total hours|The trial lasted a full year|All employees started at the same time","The report says total hours did not change and late arrivals fell."],
    ["Passage: 'The archive digitised its oldest maps first because the paper was fragile. Newer records remain available in the reading room.' What can be inferred?","Fragile material was prioritised for preservation","All records were destroyed after scanning|The archive stopped serving visitors|Newer records were more fragile","The reason for digitising first was the fragile condition of the maps."],
    ["Passage: 'Researchers expected the coastal trees to grow faster after rainfall. Instead, the largest increase occurred in plots with deeper soil.' What surprised the researchers?","Deeper soil was linked to the largest growth increase","Rainfall never occurred|Coastal trees stopped growing|The plots were all on rooftops","The result differed from their rainfall-based expectation."]
  ],
  ieltsGeneral:[
    ["Notice: 'Pool closed Tuesday, 9 a.m.-1 p.m. for maintenance. Members may use the North Street pool at no extra charge.' What should members do on Tuesday morning?","Use the North Street pool","Wait at the closed pool|Pay an extra fee at any pool|Visit after 1 p.m. only","The notice offers the North Street pool without an extra charge during the closure."],
    ["Email: 'Please bring your signed form to reception by Friday. Scanned copies cannot be accepted.' What must the recipient submit?","A signed paper form","An unsigned scan|A phone message|A form after Friday","The email explicitly requires a signed form at reception."],
    ["Timetable: 'Workshop A: 10:00, Room 2. Workshop B: 11:30, Room 5. Registration closes at 9:45.' When does registration close?","9:45","10:00|11:30|12:00","The timetable states that registration closes at 9:45."],
    ["Message: 'The delivery is delayed until Thursday. If you will not be home, choose a collection point in your account.' What should a customer do if unavailable?","Choose a collection point","Cancel the account|Call before Wednesday|Pay the driver in advance","The message directs unavailable customers to select a collection point."],
    ["Policy: 'Employees may exchange one shift per month with a trained colleague after manager approval.' What is required for a shift exchange?","A trained colleague and manager approval","Two exchanges every week|Approval from a customer|A change to the monthly pay date","Both conditions are stated in the policy."]
  ],
  ieltsListening:[
    ["Transcript: 'The information desk is beside the main entrance, opposite the cafe.' Where is the desk?","Beside the main entrance, opposite the cafe","On the upper floor|Behind the cafe|Next to the car park","The transcript gives the desk's position relative to the entrance and cafe."],
    ["Transcript: 'The coach leaves at 8:20, but passengers should board by 8:10.' By what time should passengers board?","8:10","8:20|8:30|8:00","Boarding is requested ten minutes before the 8:20 departure."],
    ["Transcript: 'The guided tour is free, but visitors need to reserve a place online.' What must visitors do?","Reserve a place online","Buy a ticket at the door|Arrive after the tour begins|Bring their own guide","The tour has no fee, but a reservation is required."],
    ["Transcript: 'For the best view, use the west stairway. The lift is temporarily out of service.' Which route is recommended?","The west stairway","The lift|The east service road|The basement corridor","The speaker recommends the west stairway because the lift is unavailable."],
    ["Transcript: 'Please return borrowed headphones to the counter before leaving the language lab.' Where should headphones be returned?","The counter","The library entrance|The classroom shelf|The security office","The instruction says to return them to the counter."]
  ],
  ieltsWriting:[
    ["For an IELTS Academic Task 1 response, what should the opening sentence do?","Paraphrase what the visual presents","Give a personal opinion|List every figure in order|Add facts not shown in the visual","A concise paraphrase introduces the visual without adding unsupported information."],
    ["What is the best approach to an IELTS Task 2 introduction?","Introduce the issue and state a clear position when asked","Copy the prompt word for word|Add several unrelated examples|Save the main position for the final line","A focused introduction frames the issue and makes the response direction clear."],
    ["A report compares four years of data. Which approach is strongest?","Select key trends and make accurate comparisons","Describe each number with no overview|Explain why the data changed without evidence|Repeat the chart title","Task 1 rewards an overview and relevant comparisons rather than an unsupported explanation."],
    ["Which linking phrase best signals a contrast between two views?","However","For example|As a result|In addition","However clearly signals contrast; the other options show examples, results or addition."],
    ["What should you do if you are unsure of a fact in an essay?","Develop a relevant reason or example you can explain","Invent a statistic|Change the topic|Use a memorised paragraph that does not fit","A clear, relevant explanation is more effective than unsupported invented evidence."]
  ],
  ieltsSpeaking:[
    ["Which answer best develops the prompt 'What do you enjoy about your hometown?'","I like its public gardens because I can walk there after work; the weekend market is another favourite.","Yes, it is nice.|My hometown is the best place in the world and everyone should move there.|I do not know.","The first response gives a direct answer and specific supporting details."],
    ["If you need a moment to think during the speaking test, what is a natural strategy?","Use a brief pause or a simple phrase such as 'Let me think about that.'","Stay silent for a long time|Repeat the question several times|Use an unrelated memorised speech","A short, natural pause helps you organise an answer without changing the topic."],
    ["For a Part 2 cue card, what is a useful way to organise your response?","Cover the prompt points in a clear sequence and add relevant detail","Give only a one-sentence answer|Ignore the cue card and discuss another topic|Recite a fixed answer regardless of the prompt","A simple sequence helps address the prompt fully and maintain coherence."],
    ["Which response best answers 'Do you prefer studying alone or with others?'","Usually alone, because I can focus; for difficult topics, discussing ideas with a group helps.","Studying is important for everyone.|I prefer the one that is best.|I studied yesterday.","The response states a preference and supports it with a relevant qualification."],
    ["What is the strongest way to handle an unfamiliar speaking question?","Answer the part you understand and explain your view with a relevant example","Claim expertise you do not have|Change to a memorised topic|Stop after one word","A relevant, honest answer with an example is better than an unrelated script."]
  ],
  it:[
    ["Which component temporarily stores data and instructions currently in use?","RAM","SSD|Power supply|Monitor","RAM is volatile working memory used by active programs."],
    ["What is the main purpose of an operating system?","Manage hardware resources and provide services to applications","Create internet cables|Replace the CPU|Store electricity","An operating system coordinates hardware, files, memory and application services."],
    ["Which device forwards network traffic between different networks?","Router","Keyboard|Printer|Webcam","A router directs packets between networks."],
    ["What does HTTPS add to HTTP for a website connection?","Encryption and authenticated server identity using TLS","A larger monitor resolution|Automatic file compression|A faster processor","HTTPS uses TLS to protect the connection and authenticate the server."],
    ["Which practice best protects an account from password reuse attacks?","Use a unique password for each account and enable multi-factor authentication","Share one long password with coworkers|Save passwords in a public document|Turn off account alerts","Unique credentials limit reuse risk; MFA adds another verification factor."],
    ["In a spreadsheet, what does the formula =SUM(A1:A5) do?","Adds the values in cells A1 through A5","Counts only empty cells|Sorts rows alphabetically|Finds the largest text value","SUM adds the values in the specified cell range."],
    ["Which statement best describes a relational database table?","Rows represent records and columns represent fields","It can store only images|Every row must contain the same text|It is a type of network cable","Relational tables organise records as rows and attributes as columns."],
    ["What is a primary key used for in a database table?","Uniquely identify each record","Encrypt the whole database automatically|Sort every query by date|Replace all foreign keys","A primary key uniquely identifies each row."],
    ["What does a version-control system such as Git help a team do?","Track changes and collaborate on source files","Increase screen brightness|Repair damaged network cables|Replace software testing","Version control records file history and supports collaborative changes."],
    ["A computer cannot connect to Wi-Fi while other devices can. What is a sensible first check?","Confirm Wi-Fi is enabled and reconnect to the correct network","Reinstall every application|Delete all personal files|Replace the router immediately","Start with device settings and the selected network before trying disruptive fixes."],
    ["Which unit is commonly used to describe a network's data-transfer rate?","bits per second","pixels per inch|degrees Celsius|pages per minute","Network throughput is commonly expressed in bits per second."],
    ["What is cloud computing in everyday use?","Using computing services delivered over a network","Saving files only in a computer's cache|A type of monitor coating|A local keyboard shortcut","Cloud services provide computing resources through a network, often the internet."]
  ]
};

const interviewCategories=[
  {
    id:"opening",title:"Opening & First Impressions",description:"Introductions, confidence, and a clear first answer.",
    questions:[
      {prompt:"Tell me about yourself.",guide:"Aim for 60-90 seconds: what you do now, the most relevant experience, and why this role is a logical next step.",example:"I am a [role or graduate] focused on [relevant area]. In my recent [project or role], I [specific contribution]. I am now looking to use that experience in a role where I can [role-relevant goal]."},
      {prompt:"How would you describe yourself in three words?",guide:"Choose qualities that matter for this role and support at least one with a brief example.",example:"Curious, dependable, and collaborative. For example, I ask clarifying questions early and keep teammates updated so shared work stays on track."},
      {prompt:"What would you like the interviewer to remember about you?",guide:"Close the opening with one relevant strength and evidence, not a list of unsupported adjectives.",example:"I combine careful follow-through with a willingness to learn. In my last project, I documented the process so the next person could complete it consistently."}
    ]
  },
  {
    id:"background",title:"Education & Experience",description:"Connect your studies, projects, and experience to the role.",
    questions:[
      {prompt:"Walk me through the experience most relevant to this role.",guide:"Choose one or two relevant examples. Explain your responsibility, action, and result in plain language.",example:"In [project or role], I was responsible for [task]. I [action you personally took], which helped the team [verifiable result or learning]."},
      {prompt:"Which achievement are you most proud of, and why?",guide:"Pick a specific achievement. Make your own contribution clear and explain its impact.",example:"I am proud of [achievement] because it addressed [need]. I contributed by [actions], and the outcome was [measurable or observable result]."},
      {prompt:"Tell me about a project you completed from start to finish.",guide:"Cover the goal, your plan, one obstacle, and what you learned. Be clear about your part versus the team's.",example:"The goal was [goal]. I planned [steps], handled [your contribution], and adjusted when [obstacle]. We delivered [outcome], and I learned [lesson]."}
    ]
  },
  {
    id:"motivation",title:"Motivation & Role Fit",description:"Show why this role fits your goals and strengths.",
    questions:[
      {prompt:"Why are you interested in this role?",guide:"Link two real responsibilities in the job description to your skills, interests, or next learning goal.",example:"This role combines [responsibility] and [responsibility], which match my experience in [area]. I am especially interested in contributing to [specific work] while developing [relevant skill]."},
      {prompt:"Why should we select you?",guide:"Choose two requirements and connect each to evidence. Avoid claiming you are the best candidate.",example:"You are looking for [requirement] and [requirement]. I can show those through [example one] and [example two], and I would bring a thoughtful, reliable approach to the team."},
      {prompt:"What do you understand about the work this team does?",guide:"Use information you have actually verified about the employer or role. If unsure, state what you understand and ask a focused question.",example:"From the role description and information I reviewed, the team focuses on [verified area]. I would like to understand how this position contributes to [specific responsibility]."}
    ]
  },
  {
    id:"growth",title:"Strengths, Growth & Feedback",description:"Discuss strengths honestly and show how you learn.",
    questions:[
      {prompt:"What is one strength you would bring to this role?",guide:"Name one role-relevant strength, then give a short example showing it in action.",example:"One strength is [strength]. In [situation], I used it to [action], which led to [result or useful learning]."},
      {prompt:"What skill are you currently working to improve?",guide:"Choose a real, manageable development area. Explain the steps you are taking and how you measure progress.",example:"I am improving [skill]. I have been practising by [specific action] and asking for feedback on [measure], so I can see where I am making progress."},
      {prompt:"Tell me about feedback that changed how you work.",guide:"Show that you listened, acted, and checked whether the change helped.",example:"I was advised to [feedback]. I started [change], then asked for follow-up feedback. It helped me [improvement] and is now part of my routine."}
    ]
  },
  {
    id:"behavioral",title:"Behavioural & STAR Questions",description:"Build concise examples using Situation, Task, Action, and Result.",
    questions:[
      {prompt:"Tell me about a difficult goal you achieved.",guide:"Use STAR: set the context briefly, clarify your responsibility, focus on your actions, and finish with the result.",example:"The situation was [context]. I needed to [task]. I [two actions you took], and the result was [outcome]. I learned [lesson relevant to this role]."},
      {prompt:"Describe a mistake or setback and what you did next.",guide:"Choose a genuine, bounded example. Take responsibility, explain the fix, and share what you changed afterward.",example:"I [briefly describe the mistake]. I told [relevant person], corrected it by [action], and added [prevention step] so it was less likely to happen again."},
      {prompt:"When have you had to meet a tight deadline?",guide:"Explain how you clarified priorities, communicated trade-offs, and protected quality.",example:"I confirmed what was essential, broke the work into checkpoints, and updated the people depending on it. I delivered [result] and flagged [trade-off] early."}
    ]
  },
  {
    id:"teamwork",title:"Teamwork & Conflict",description:"Show respect, communication, and shared ownership.",
    questions:[
      {prompt:"Tell me about a disagreement with a teammate.",guide:"Describe the issue without blaming. Explain how you listened, compared evidence, and agreed on a next step.",example:"We disagreed about [decision]. I asked what mattered most to each of us, compared the options against [shared goal], and we agreed to [action]."},
      {prompt:"How do you help a team when work gets busy?",guide:"Give an example of communication or support while keeping ownership and priorities clear.",example:"I check which tasks are most urgent, make my progress visible, and offer help where it will unblock the team without losing track of my own commitments."},
      {prompt:"What would you do if a teammate repeatedly missed a commitment?",guide:"Start with a private, respectful conversation, clarify impact and barriers, agree on a plan, then escalate appropriately if needed.",example:"I would speak with them privately, describe the impact factually, and ask what is getting in the way. We would agree on a realistic next checkpoint; if risk remained, I would inform the lead early."}
    ]
  },
  {
    id:"situational",title:"Situational & Problem-Solving",description:"Practise calm, structured decisions when the answer is not obvious.",
    questions:[
      {prompt:"How would you handle two urgent tasks with the same deadline?",guide:"Clarify impact and dependencies, confirm priorities with the right person, and communicate a realistic plan.",example:"I would check which task has the greatest impact or blocks others, estimate the effort, and ask my manager to confirm the order. I would then share milestones and any risk early."},
      {prompt:"What would you do if instructions were unclear?",guide:"Identify the specific ambiguity, check available information, and ask a concise question before making a risky assumption.",example:"I would summarise what I understand, identify the decision that is unclear, and ask for confirmation. If timing is tight, I would propose a safe next step while waiting."},
      {prompt:"How would you respond to an upset customer or service user?",guide:"Listen without interrupting, acknowledge the concern, check the facts, explain the next step, and follow through.",example:"I would let them explain, acknowledge the impact, and verify what happened. Then I would explain what I can do and when I will update them, and make sure I follow through."}
    ]
  },
  {
    id:"technical",title:"Technical & Role Skills",description:"Explain your thinking, troubleshoot methodically, and learn new tools.",
    questions:[
      {prompt:"Explain a technical idea from your field to someone new to it.",guide:"Use plain language, one familiar comparison, and a quick check that the explanation made sense.",example:"I would describe [idea] as [simple comparison], explain why it matters for [real task], and ask which part they would like me to clarify."},
      {prompt:"How do you investigate a problem you have not seen before?",guide:"Reproduce it, gather evidence, isolate variables, test one change at a time, and document the result.",example:"I first clarify the expected and actual behaviour, then gather logs or examples. I test the smallest likely cause, record each change, and share the evidence if I need help."},
      {prompt:"How do you approach learning an unfamiliar tool or process?",guide:"Start with the task and reliable documentation, practise on a small example, then confirm your result with feedback.",example:"I identify what I need the tool to do, follow its trusted documentation, and try a small task. I compare the result with expectations and ask for review before using it on critical work."}
    ]
  },
  {
    id:"closing",title:"Availability, Questions & Closing",description:"Finish professionally and leave space for the interviewer's questions.",
    questions:[
      {prompt:"What are your career goals for the next few years?",guide:"Give a realistic direction tied to skills and contribution. Avoid promising a title or timeline you cannot control.",example:"I want to deepen my capability in [relevant area], take ownership of increasingly complex work, and contribute reliably to [team or service goal]."},
      {prompt:"What are your salary expectations?",guide:"Research the role and location first. Give a considered range if appropriate, explain that it depends on the full role, and stay open to discussion.",example:"Based on my research for comparable roles in [location], I am considering [researched range]. I am open to discussing the full responsibilities and compensation package."},
      {prompt:"What questions would you like to ask us?",guide:"Ask about success in the role, team priorities, support, or the next steps. Use questions that you genuinely want answered.",example:"What would success look like in the first few months? Which team priority would this role contribute to first?"},
      {prompt:"Is there anything else you would like us to know?",guide:"Briefly reinforce your fit, mention one piece of relevant evidence, and thank the interviewer.",example:"I would add that [relevant strength] is something I have demonstrated through [example]. I am interested in the role and appreciate the chance to learn more about the team."}
    ]
  }
];

const ieltsTaskSets={
  academic:[
    {skill:"WRITING TASK 1",title:"Summarise a line graph",prompt:"The number of visitors to a public museum was 120,000 in 2019, fell to 70,000 in 2020, then rose to 115,000 in 2021 and 150,000 in 2022. Summarise the main features and make relevant comparisons.",guide:"Write at least 150 words. Paraphrase the task, give a clear overview, then compare the main changes. Do not explain causes that are not given."},
    {skill:"WRITING TASK 2",title:"Technology and learning",prompt:"Some people believe online learning can replace most classroom teaching, while others think in-person classes remain essential. Discuss both views and give your own opinion.",guide:"Write at least 250 words. Address both views, state your position clearly, and support each main point with a relevant explanation or example."},
    {skill:"SPEAKING PART 2",title:"Describe a skill you learned",prompt:"Describe a useful skill you learned. You should say what the skill is, how you learned it, how long it took, and explain why it is useful to you.",guide:"Take one minute to make brief notes, then speak for up to two minutes. Use a simple timeline and include one specific example."},
    {skill:"SPEAKING PART 3",title:"Learning throughout life",prompt:"Why do some people continue learning new skills as adults? Should employers provide more training for their staff?",guide:"Give a direct view, explain why, and add an example or qualification. Develop each answer rather than listing ideas."}
  ],
  general:[
    {skill:"WRITING TASK 1",title:"Write a letter about a repair",prompt:"You rent an apartment and a kitchen appliance has stopped working. Write to your landlord. Explain what has happened, say when the problem began, and ask what action should be taken.",guide:"Write at least 150 words. Choose a suitable tone, cover all three points, and organise the letter with a greeting, clear paragraphs, and an appropriate closing."},
    {skill:"WRITING TASK 2",title:"Public transport investment",prompt:"Some people think governments should spend more money on public transport rather than building new roads. To what extent do you agree or disagree?",guide:"Write at least 250 words. State your position, organise your reasons into paragraphs, and support your ideas with relevant examples."},
    {skill:"SPEAKING PART 2",title:"Describe a helpful person",prompt:"Describe a person who helped you. You should say who the person is, when they helped you, what they did, and explain how you felt about it.",guide:"Take one minute to make brief notes, then speak for up to two minutes. Keep the story in a clear order and include concrete details."},
    {skill:"SPEAKING PART 3",title:"Helping in communities",prompt:"Why do people volunteer in their communities? What kinds of help are most valuable in a local area?",guide:"Give a direct view, explain why, and add a relevant example or qualification. Develop each answer rather than listing ideas."}
  ]
};

const bankTranslations={
  hi:{
    english:[
      {stem:"'Prudent' का समानार्थी शब्द चुनें।",why:"Prudent व्यक्ति सावधानी और अच्छे निर्णय से काम करता है।"},
      {stem:"'Scarce' का विलोम शब्द चुनें।",why:"Scarce का अर्थ है कम उपलब्ध; abundant का अर्थ है भरपूर।"},
      {stem:"रिक्त स्थान भरें: Each of the candidates ___ a valid ID.",why:"Each के साथ एकवचन क्रिया का प्रयोग होता है।"},
      {stem:"रिक्त स्थान भरें: She has lived here ___ 2020.",why:"समय के शुरुआती बिंदु के साथ since का प्रयोग करें।"},
      {stem:"सही वर्तनी वाला शब्द चुनें।",why:"Accommodation में दो c और दो m होते हैं।"},
      {stem:"'At the eleventh hour' मुहावरे का अर्थ क्या है?",why:"इस मुहावरे का अर्थ है आखिरी संभव समय पर।"},
      {stem:"'They approved the proposal.' का सही passive रूप चुनें।",why:"एकवचन subject और simple past में was के साथ past participle का प्रयोग करें।"},
      {stem:"रिक्त स्थान भरें: Neither of these solutions ___ suitable.",why:"इस वाक्य में Neither को एकवचन माना जाता है।"},
      {stem:"'Diligent' के सबसे करीब अर्थ वाला शब्द चुनें।",why:"Diligent उस व्यक्ति के लिए है जो मेहनत और सावधानी से काम करता है।"}
    ],
    gk:[
      {stem:"अस्पृश्यता को कौन-सा अनुच्छेद समाप्त करता है?",answer:"अनुच्छेद 17",options:["अनुच्छेद 17","अनुच्छेद 14","अनुच्छेद 19","अनुच्छेद 21"],why:"अनुच्छेद 17 अस्पृश्यता को समाप्त करता है।"},
      {stem:"केंद्र और राज्यों के बीच कुछ कर-राजस्व बाँटने की सिफारिश कौन-सी संस्था करती है?",answer:"वित्त आयोग",options:["वित्त आयोग","निर्वाचन आयोग","नीति आयोग","भारत के नियंत्रक एवं महालेखा परीक्षक"],why:"वित्त आयोग का गठन संविधान के अनुच्छेद 280 के तहत होता है।"},
      {stem:"प्लासी का युद्ध किस वर्ष लड़ा गया था?",answer:"1757",options:["1757","1764","1857","1707"],why:"प्लासी का युद्ध 1757 में हुआ था। बक्सर का युद्ध इसके बाद 1764 में हुआ।"},
      {stem:"दक्कन के पठार में कपास की खेती के लिए कौन-सी मिट्टी उपयुक्त है?",answer:"काली मिट्टी",options:["काली मिट्टी","लैटेराइट मिट्टी","मरुस्थलीय मिट्टी","पर्वतीय मिट्टी"],why:"काली मिट्टी नमी बनाए रखती है और कपास के लिए उपयुक्त है।"},
      {stem:"दांडी मार्च कहाँ समाप्त हुआ था?",answer:"दांडी",options:["दांडी","सूरत","चंपारण","वर्धा"],why:"यह मार्च समुद्र तट पर स्थित दांडी गाँव में समाप्त हुआ था।"},
      {stem:"संसद के किस सदन में Money Bill पेश किया जा सकता है?",answer:"लोकसभा",options:["लोकसभा","राज्यसभा","किसी भी सदन में","संयुक्त बैठक में"],why:"Money Bill लोकसभा में पेश किया जाता है।"},
      {stem:"कौन-सी नदी भ्रंश घाटी से होकर बहती है और अरब सागर में गिरती है?",answer:"नर्मदा",options:["नर्मदा","गोदावरी","महानदी","कावेरी"],why:"नर्मदा भ्रंश घाटी से होकर पश्चिम की ओर बहती है।"},
      {stem:"संविधान में मान्यता प्राप्त भाषाएँ किस अनुसूची में दी गई हैं?",answer:"आठवीं अनुसूची",options:["आठवीं अनुसूची","पाँचवीं अनुसूची","सातवीं अनुसूची","दसवीं अनुसूची"],why:"आठवीं अनुसूची में मान्यता प्राप्त भाषाओं की सूची है।"}
    ],
    science:[
      {stem:"मानव कोशिका में aerobic ATP बनने का मुख्य स्थान कौन-सा अंगक है?",answer:"माइटोकॉन्ड्रिया",options:["माइटोकॉन्ड्रिया","गॉल्जी तंत्र","राइबोसोम","लाइसोसोम"],why:"माइटोकॉन्ड्रिया oxidative phosphorylation द्वारा ATP बनाते हैं।"},
      {stem:"विद्युत प्रतिरोध की SI इकाई क्या है?",answer:"ओम",options:["ओम","वोल्ट","एम्पियर","जूल"],why:"ओम, विद्युत प्रतिरोध की इकाई है।"},
      {stem:"प्रकाश संश्लेषण के दौरान पौधे कौन-सी गैस छोड़ते हैं?",answer:"ऑक्सीजन",options:["ऑक्सीजन","नाइट्रोजन","हाइड्रोजन","मीथेन"],why:"प्रकाश अभिक्रिया में पानी के विभाजन से ऑक्सीजन निकलती है।"},
      {stem:"निकट दृष्टि दोष (myopia) को ठीक करने के लिए कौन-सा लेंस उपयोग होता है?",answer:"अवतल लेंस",options:["अवतल लेंस","उत्तल लेंस","केवल द्विफोकसी लेंस","समतल काँच"],why:"अवतल लेंस प्रकाश को फैलाता है, जिससे प्रतिबिंब रेटिना पर बनता है।"},
      {stem:"कौन-सी रक्त कोशिकाएँ मुख्य रूप से ऑक्सीजन पहुँचाती हैं?",answer:"लाल रक्त कोशिकाएँ",options:["लाल रक्त कोशिकाएँ","प्लेटलेट्स","न्यूट्रोफिल","लिम्फोसाइट"],why:"लाल रक्त कोशिकाओं में मौजूद हीमोग्लोबिन ऑक्सीजन से जुड़ता है।"},
      {stem:"25°C पर शुद्ध पानी का pH कितना होता है?",answer:"7",options:["7","1","5","14"],why:"25°C पर शुद्ध पानी उदासीन होता है और उसका pH 7 होता है।"}
    ],
    teaching:[
      {stem:"सीखने की प्रक्रिया के दौरान शिक्षक को पढ़ाने का तरीका बदलने में कौन-सा आकलन मदद करता है?",answer:"रचनात्मक आकलन",options:["रचनात्मक आकलन","अंतिम प्रमाणन","प्रवेश जाँच","वार्षिक ग्रेडिंग"],why:"रचनात्मक आकलन तुरंत पढ़ाने के तरीके में बदलाव के लिए जानकारी देता है।"},
      {stem:"शिक्षण में scaffolding क्या है?",answer:"ऐसा अस्थायी सहारा जिसे धीरे-धीरे कम किया जाता है",options:["ऐसा अस्थायी सहारा जिसे धीरे-धीरे कम किया जाता है","सबके लिए एक जैसा गृहकार्य","अंतिम परीक्षा का अंक","बिना प्रतिक्रिया के याद करना"],why:"Scaffolding सीखने वालों को धीरे-धीरे स्वतंत्र बनने में मदद करता है।"},
      {stem:"कम दृष्टि वाले विद्यार्थी के लिए पढ़ने का काम सुलभ बनाने का अच्छा तरीका क्या है?",answer:"बड़े अक्षरों वाली या सुलभ डिजिटल प्रति देना",options:["बड़े अक्षरों वाली या सुलभ डिजिटल प्रति देना","सीखने का उद्देश्य हटा देना","दूसरे विद्यार्थी से परीक्षा देने को कहना","छोटे अक्षरों में लिखने को कहना"],why:"सुलभ प्रारूप विद्यार्थी को वही पढ़ने की सामग्री उपलब्ध कराता है।"},
      {stem:"किस प्रतिक्रिया से विद्यार्थी को अगला कदम स्पष्ट होता है?",answer:"विशिष्ट अगला कदम बताने वाली प्रतिक्रिया",options:["विशिष्ट अगला कदम बताने वाली प्रतिक्रिया","केवल रैंक बताना","सामान्य प्रशंसा करना","पाठ्यक्रम खत्म होने के बाद देना"],why:"स्पष्ट अगला कदम विद्यार्थी को बताता है कि सुधार कैसे करना है।"},
      {stem:"Rubric विद्यार्थियों को क्या बताता है?",answer:"मूल्यांकन के मानदंड और प्रदर्शन के स्तर",options:["मूल्यांकन के मानदंड और प्रदर्शन के स्तर","केवल समय-सीमा","कक्षा की उपस्थिति सूची","अध्यायों का क्रम"],why:"Rubric बताता है कि किस चीज़ का मूल्यांकन होगा और अलग-अलग स्तर कैसे दिखते हैं।"},
      {stem:"Diagnostic assessment का उद्देश्य क्या है?",answer:"पहले से मौजूद ज्ञान और सीखने की कमियों को पहचानना",options:["पहले से मौजूद ज्ञान और सीखने की कमियों को पहचानना","अंतिम ग्रेड देना","स्कूलों की रैंकिंग करना","रोज़ की उपस्थिति दर्ज करना"],why:"Diagnostic जानकारी से मौजूदा सीखने की ज़रूरतों के अनुसार योजना बनाई जाती है।"}
    ]
  },
  pa:{
    english:[
      {stem:"'Prudent' ਦਾ ਸਮਾਨਾਰਥਕ ਸ਼ਬਦ ਚੁਣੋ।",why:"Prudent ਵਿਅਕਤੀ ਸਾਵਧਾਨੀ ਅਤੇ ਚੰਗੀ ਸਮਝ ਨਾਲ ਕੰਮ ਕਰਦਾ ਹੈ।"},
      {stem:"'Scarce' ਦਾ ਵਿਰੋਧੀ ਸ਼ਬਦ ਚੁਣੋ।",why:"Scarce ਦਾ ਅਰਥ ਹੈ ਘੱਟ ਉਪਲਬਧ; abundant ਦਾ ਅਰਥ ਹੈ ਭਰਪੂਰ।"},
      {stem:"ਖਾਲੀ ਥਾਂ ਭਰੋ: Each of the candidates ___ a valid ID.",why:"Each ਨਾਲ ਇਕਵਚਨ ਕਿਰਿਆ ਵਰਤੀ ਜਾਂਦੀ ਹੈ।"},
      {stem:"ਖਾਲੀ ਥਾਂ ਭਰੋ: She has lived here ___ 2020.",why:"ਸਮੇਂ ਦੇ ਸ਼ੁਰੂਆਤੀ ਬਿੰਦੂ ਨਾਲ since ਵਰਤੋ।"},
      {stem:"ਸਹੀ ਸਪੈਲਿੰਗ ਵਾਲਾ ਸ਼ਬਦ ਚੁਣੋ।",why:"Accommodation ਵਿੱਚ ਦੋ c ਅਤੇ ਦੋ m ਹੁੰਦੇ ਹਨ।"},
      {stem:"'At the eleventh hour' ਮੁਹਾਵਰੇ ਦਾ ਕੀ ਅਰਥ ਹੈ?",why:"ਇਸ ਮੁਹਾਵਰੇ ਦਾ ਮਤਲਬ ਹੈ ਆਖਰੀ ਸੰਭਵ ਵੇਲੇ।"},
      {stem:"'They approved the proposal.' ਦਾ ਸਹੀ passive ਰੂਪ ਚੁਣੋ।",why:"ਇਕਵਚਨ subject ਅਤੇ simple past ਲਈ was ਨਾਲ past participle ਵਰਤੋ।"},
      {stem:"ਖਾਲੀ ਥਾਂ ਭਰੋ: Neither of these solutions ___ suitable.",why:"ਇਸ ਵਾਕ ਵਿੱਚ Neither ਨੂੰ ਇਕਵਚਨ ਮੰਨਿਆ ਜਾਂਦਾ ਹੈ।"},
      {stem:"'Diligent' ਦੇ ਸਭ ਤੋਂ ਨੇੜੇ ਅਰਥ ਵਾਲਾ ਸ਼ਬਦ ਚੁਣੋ।",why:"Diligent ਉਸ ਵਿਅਕਤੀ ਲਈ ਵਰਤਿਆ ਜਾਂਦਾ ਹੈ ਜੋ ਮਿਹਨਤ ਅਤੇ ਧਿਆਨ ਨਾਲ ਕੰਮ ਕਰਦਾ ਹੈ।"}
    ],
    gk:[
      {stem:"ਛੂਆਛੂਤ ਨੂੰ ਕਿਹੜਾ ਅਨੁਛੇਦ ਖਤਮ ਕਰਦਾ ਹੈ?",answer:"ਅਨੁਛੇਦ 17",options:["ਅਨੁਛੇਦ 17","ਅਨੁਛੇਦ 14","ਅਨੁਛੇਦ 19","ਅਨੁਛੇਦ 21"],why:"ਅਨੁਛੇਦ 17 ਛੂਆਛੂਤ ਨੂੰ ਖਤਮ ਕਰਦਾ ਹੈ।"},
      {stem:"ਕੇਂਦਰ ਅਤੇ ਰਾਜਾਂ ਵਿਚਕਾਰ ਕੁਝ ਕਰ-ਮਾਲੀਏ ਦੀ ਵੰਡ ਦੀ ਸਿਫ਼ਾਰਸ਼ ਕਿਹੜੀ ਸੰਸਥਾ ਕਰਦੀ ਹੈ?",answer:"ਵਿੱਤ ਕਮਿਸ਼ਨ",options:["ਵਿੱਤ ਕਮਿਸ਼ਨ","ਚੋਣ ਕਮਿਸ਼ਨ","ਨੀਤੀ ਆਯੋਗ","ਭਾਰਤ ਦਾ ਕੰਟਰੋਲਰ ਅਤੇ ਆਡੀਟਰ ਜਨਰਲ"],why:"ਵਿੱਤ ਕਮਿਸ਼ਨ ਦੀ ਸਥਾਪਨਾ ਸੰਵਿਧਾਨ ਦੇ ਅਨੁਛੇਦ 280 ਅਧੀਨ ਹੁੰਦੀ ਹੈ।"},
      {stem:"ਪਲਾਸੀ ਦੀ ਲੜਾਈ ਕਿਹੜੇ ਸਾਲ ਹੋਈ ਸੀ?",answer:"1757",options:["1757","1764","1857","1707"],why:"ਪਲਾਸੀ ਦੀ ਲੜਾਈ 1757 ਵਿੱਚ ਹੋਈ ਸੀ। ਬਕਸਰ ਦੀ ਲੜਾਈ ਇਸ ਤੋਂ ਬਾਅਦ 1764 ਵਿੱਚ ਹੋਈ।"},
      {stem:"ਦੱਖਣੀ ਪਠਾਰ ਵਿੱਚ ਕਪਾਹ ਦੀ ਖੇਤੀ ਲਈ ਕਿਹੜੀ ਮਿੱਟੀ ਢੁਕਵੀਂ ਹੈ?",answer:"ਕਾਲੀ ਮਿੱਟੀ",options:["ਕਾਲੀ ਮਿੱਟੀ","ਲੈਟਰਾਈਟ ਮਿੱਟੀ","ਰੇਗਿਸਤਾਨੀ ਮਿੱਟੀ","ਪਹਾੜੀ ਮਿੱਟੀ"],why:"ਕਾਲੀ ਮਿੱਟੀ ਨਮੀ ਸੰਭਾਲਦੀ ਹੈ ਅਤੇ ਕਪਾਹ ਲਈ ਢੁਕਵੀਂ ਹੈ।"},
      {stem:"ਦਾਂਡੀ ਮਾਰਚ ਕਿੱਥੇ ਖਤਮ ਹੋਇਆ ਸੀ?",answer:"ਦਾਂਡੀ",options:["ਦਾਂਡੀ","ਸੂਰਤ","ਚੰਪਾਰਣ","ਵਰਧਾ"],why:"ਇਹ ਮਾਰਚ ਸਮੁੰਦਰੀ ਕੰਢੇ ਦੇ ਪਿੰਡ ਦਾਂਡੀ ਵਿੱਚ ਖਤਮ ਹੋਇਆ ਸੀ।"},
      {stem:"ਸੰਸਦ ਦੇ ਕਿਹੜੇ ਸਦਨ ਵਿੱਚ Money Bill ਪੇਸ਼ ਕੀਤਾ ਜਾ ਸਕਦਾ ਹੈ?",answer:"ਲੋਕ ਸਭਾ",options:["ਲੋਕ ਸਭਾ","ਰਾਜ ਸਭਾ","ਕਿਸੇ ਵੀ ਸਦਨ ਵਿੱਚ","ਸਾਂਝੀ ਬੈਠਕ ਵਿੱਚ"],why:"Money Bill ਲੋਕ ਸਭਾ ਵਿੱਚ ਪੇਸ਼ ਕੀਤਾ ਜਾਂਦਾ ਹੈ।"},
      {stem:"ਕਿਹੜੀ ਨਦੀ ਰਿਫਟ ਘਾਟੀ ਵਿੱਚੋਂ ਲੰਘ ਕੇ ਅਰਬ ਸਾਗਰ ਵਿੱਚ ਡਿੱਗਦੀ ਹੈ?",answer:"ਨਰਮਦਾ",options:["ਨਰਮਦਾ","ਗੋਦਾਵਰੀ","ਮਹਾਨਦੀ","ਕਾਵੇਰੀ"],why:"ਨਰਮਦਾ ਰਿਫਟ ਘਾਟੀ ਵਿੱਚੋਂ ਪੱਛਮ ਵੱਲ ਵਗਦੀ ਹੈ।"},
      {stem:"ਸੰਵਿਧਾਨ ਵਿੱਚ ਮਾਨਤਾ ਪ੍ਰਾਪਤ ਭਾਸ਼ਾਵਾਂ ਕਿਹੜੀ ਅਨੁਸੂਚੀ ਵਿੱਚ ਹਨ?",answer:"ਅੱਠਵੀਂ ਅਨੁਸੂਚੀ",options:["ਅੱਠਵੀਂ ਅਨੁਸੂਚੀ","ਪੰਜਵੀਂ ਅਨੁਸੂਚੀ","ਸੱਤਵੀਂ ਅਨੁਸੂਚੀ","ਦਸਵੀਂ ਅਨੁਸੂਚੀ"],why:"ਅੱਠਵੀਂ ਅਨੁਸੂਚੀ ਵਿੱਚ ਮਾਨਤਾ ਪ੍ਰਾਪਤ ਭਾਸ਼ਾਵਾਂ ਦੀ ਸੂਚੀ ਹੈ।"}
    ],
    science:[
      {stem:"ਮਨੁੱਖੀ ਕੋਸ਼ਿਕਾ ਵਿੱਚ aerobic ATP ਬਣਨ ਦਾ ਮੁੱਖ ਸਥਾਨ ਕਿਹੜਾ ਅੰਗਕ ਹੈ?",answer:"ਮਾਈਟੋਕੌਂਡ੍ਰੀਆ",options:["ਮਾਈਟੋਕੌਂਡ੍ਰੀਆ","ਗੋਲਜੀ ਤੰਤਰ","ਰਾਈਬੋਸੋਮ","ਲਾਈਸੋਸੋਮ"],why:"ਮਾਈਟੋਕੌਂਡ੍ਰੀਆ oxidative phosphorylation ਰਾਹੀਂ ATP ਬਣਾਉਂਦੇ ਹਨ।"},
      {stem:"ਬਿਜਲੀ ਰੋਧ ਦੀ SI ਇਕਾਈ ਕੀ ਹੈ?",answer:"ਓਹਮ",options:["ਓਹਮ","ਵੋਲਟ","ਐਂਪੀਅਰ","ਜੂਲ"],why:"ਓਹਮ ਬਿਜਲੀ ਰੋਧ ਦੀ ਇਕਾਈ ਹੈ।"},
      {stem:"ਪ੍ਰਕਾਸ਼ ਸੰਸ਼ਲੇਸ਼ਣ ਦੌਰਾਨ ਪੌਦੇ ਕਿਹੜੀ ਗੈਸ ਛੱਡਦੇ ਹਨ?",answer:"ਆਕਸੀਜਨ",options:["ਆਕਸੀਜਨ","ਨਾਈਟ੍ਰੋਜਨ","ਹਾਈਡ੍ਰੋਜਨ","ਮੀਥੇਨ"],why:"ਰੌਸ਼ਨੀ ਵਾਲੀ ਕਿਰਿਆ ਵਿੱਚ ਪਾਣੀ ਦੇ ਟੁੱਟਣ ਨਾਲ ਆਕਸੀਜਨ ਨਿਕਲਦੀ ਹੈ।"},
      {stem:"ਨੇੜੇ ਦੀ ਨਜ਼ਰ ਦੀ ਕਮਜ਼ੋਰੀ (myopia) ਠੀਕ ਕਰਨ ਲਈ ਕਿਹੜਾ ਲੈਂਸ ਵਰਤਿਆ ਜਾਂਦਾ ਹੈ?",answer:"ਅਵਤਲ ਲੈਂਸ",options:["ਅਵਤਲ ਲੈਂਸ","ਉੱਤਲ ਲੈਂਸ","ਸਿਰਫ਼ ਦੋ-ਫੋਕਸੀ ਲੈਂਸ","ਸਮਤਲ ਕੱਚ"],why:"ਅਵਤਲ ਲੈਂਸ ਰੌਸ਼ਨੀ ਨੂੰ ਫੈਲਾਉਂਦਾ ਹੈ ਤਾਂ ਜੋ ਤਸਵੀਰ ਰੈਟਿਨਾ ਉੱਤੇ ਬਣੇ।"},
      {stem:"ਕਿਹੜੀਆਂ ਖੂਨ ਦੀਆਂ ਕੋਸ਼ਿਕਾਵਾਂ ਮੁੱਖ ਤੌਰ 'ਤੇ ਆਕਸੀਜਨ ਲਿਜਾਂਦੀਆਂ ਹਨ?",answer:"ਲਾਲ ਖੂਨ ਦੀਆਂ ਕੋਸ਼ਿਕਾਵਾਂ",options:["ਲਾਲ ਖੂਨ ਦੀਆਂ ਕੋਸ਼ਿਕਾਵਾਂ","ਪਲੇਟਲੈਟਸ","ਨਿਊਟ੍ਰੋਫਿਲ","ਲਿੰਫੋਸਾਈਟ"],why:"ਲਾਲ ਖੂਨ ਦੀਆਂ ਕੋਸ਼ਿਕਾਵਾਂ ਵਿੱਚ ਹੀਮੋਗਲੋਬਿਨ ਆਕਸੀਜਨ ਨਾਲ ਜੁੜਦਾ ਹੈ।"},
      {stem:"25°C 'ਤੇ ਸ਼ੁੱਧ ਪਾਣੀ ਦਾ pH ਕਿੰਨਾ ਹੁੰਦਾ ਹੈ?",answer:"7",options:["7","1","5","14"],why:"25°C 'ਤੇ ਸ਼ੁੱਧ ਪਾਣੀ neutral ਹੁੰਦਾ ਹੈ ਅਤੇ ਇਸਦਾ pH 7 ਹੁੰਦਾ ਹੈ।"}
    ],
    teaching:[
      {stem:"ਜਦੋਂ ਵਿਦਿਆਰਥੀ ਸਿੱਖ ਰਹੇ ਹੋਣ, ਅਧਿਆਪਕ ਨੂੰ ਪੜ੍ਹਾਉਣ ਦਾ ਢੰਗ ਬਦਲਣ ਵਿੱਚ ਕਿਹੜਾ ਮੁਲਾਂਕਣ ਮਦਦ ਕਰਦਾ ਹੈ?",answer:"Formative assessment",options:["Formative assessment","ਅੰਤਿਮ ਸਰਟੀਫਿਕੇਸ਼ਨ","ਦਾਖ਼ਲਾ ਜਾਂਚ","ਸਾਲਾਨਾ ਗਰੇਡਿੰਗ"],why:"Formative assessment ਤੁਰੰਤ ਪੜ੍ਹਾਉਣ ਵਿੱਚ ਬਦਲਾਅ ਲਈ ਜਾਣਕਾਰੀ ਦਿੰਦਾ ਹੈ।"},
      {stem:"ਅਧਿਆਪਨ ਵਿੱਚ scaffolding ਕੀ ਹੈ?",answer:"ਅਸਥਾਈ ਸਹਾਇਤਾ ਜਿਸਨੂੰ ਹੌਲੀ-ਹੌਲੀ ਘਟਾਇਆ ਜਾਂਦਾ ਹੈ",options:["ਅਸਥਾਈ ਸਹਾਇਤਾ ਜਿਸਨੂੰ ਹੌਲੀ-ਹੌਲੀ ਘਟਾਇਆ ਜਾਂਦਾ ਹੈ","ਹਰ ਕਿਸੇ ਲਈ ਇੱਕੋ ਜਿਹਾ ਘਰ ਦਾ ਕੰਮ","ਅੰਤਿਮ ਇਮਤਿਹਾਨ ਦਾ ਅੰਕ","ਬਿਨਾਂ feedback ਦੇ ਯਾਦ ਕਰਨਾ"],why:"Scaffolding ਸਿੱਖਣ ਵਾਲਿਆਂ ਨੂੰ ਹੌਲੀ-ਹੌਲੀ ਖੁਦਮੁਖਤਿਆਰ ਬਣਨ ਵਿੱਚ ਮਦਦ ਕਰਦੀ ਹੈ।"},
      {stem:"ਘੱਟ ਨਜ਼ਰ ਵਾਲੇ ਵਿਦਿਆਰਥੀ ਲਈ ਪੜ੍ਹਨ ਦਾ ਕੰਮ ਸੁਲਭ ਬਣਾਉਣ ਦਾ ਚੰਗਾ ਤਰੀਕਾ ਕੀ ਹੈ?",answer:"ਵੱਡੇ ਅੱਖਰਾਂ ਵਾਲੀ ਜਾਂ ਸੁਲਭ digital ਕਾਪੀ ਦੇਣਾ",options:["ਵੱਡੇ ਅੱਖਰਾਂ ਵਾਲੀ ਜਾਂ ਸੁਲਭ digital ਕਾਪੀ ਦੇਣਾ","ਸਿੱਖਣ ਦਾ ਉਦੇਸ਼ ਹਟਾਉਣਾ","ਦੂਜੇ ਵਿਦਿਆਰਥੀ ਨੂੰ ਇਮਤਿਹਾਨ ਦੇਣ ਲਈ ਕਹਿਣਾ","ਛੋਟੀ ਲਿਖਾਈ ਲਾਜ਼ਮੀ ਕਰਨਾ"],why:"ਸੁਲਭ format ਵਿਦਿਆਰਥੀ ਨੂੰ ਉਹੀ ਪੜ੍ਹਨ ਵਾਲੀ ਸਮੱਗਰੀ ਦਿੰਦਾ ਹੈ।"},
      {stem:"ਕਿਹੜਾ feedback ਵਿਦਿਆਰਥੀ ਨੂੰ ਅਗਲਾ ਕਦਮ ਦੱਸਦਾ ਹੈ?",answer:"ਖਾਸ ਅਗਲਾ ਕਦਮ ਦੱਸਣ ਵਾਲਾ feedback",options:["ਖਾਸ ਅਗਲਾ ਕਦਮ ਦੱਸਣ ਵਾਲਾ feedback","ਸਿਰਫ਼ rank ਦੱਸਣਾ","ਆਮ ਤਾਰੀਫ਼ ਕਰਨਾ","ਕੋਰਸ ਖਤਮ ਹੋਣ ਤੋਂ ਬਾਅਦ ਦੇਣਾ"],why:"ਖਾਸ ਅਗਲਾ ਕਦਮ ਦੱਸਦਾ ਹੈ ਕਿ ਸੁਧਾਰ ਕਿਵੇਂ ਕਰਨਾ ਹੈ।"},
      {stem:"Rubric ਵਿਦਿਆਰਥੀਆਂ ਨੂੰ ਕੀ ਦੱਸਦਾ ਹੈ?",answer:"ਮੁਲਾਂਕਣ ਦੇ ਮਾਪਦੰਡ ਅਤੇ ਪ੍ਰਦਰਸ਼ਨ ਦੇ ਪੱਧਰ",options:["ਮੁਲਾਂਕਣ ਦੇ ਮਾਪਦੰਡ ਅਤੇ ਪ੍ਰਦਰਸ਼ਨ ਦੇ ਪੱਧਰ","ਸਿਰਫ਼ ਆਖਰੀ ਤਾਰੀਖ","ਕਲਾਸ ਦੀ ਹਾਜ਼ਰੀ ਸੂਚੀ","ਅਧਿਆਇਆਂ ਦਾ ਕ੍ਰਮ"],why:"Rubric ਦੱਸਦਾ ਹੈ ਕਿ ਕੀ ਮੁਲਾਂਕਣ ਹੋਵੇਗਾ ਅਤੇ ਵੱਖ-ਵੱਖ ਪੱਧਰ ਕਿਹੋ ਜਿਹੇ ਹਨ।"},
      {stem:"Diagnostic assessment ਦਾ ਮਕਸਦ ਕੀ ਹੈ?",answer:"ਪਹਿਲਾਂ ਤੋਂ ਮੌਜੂਦ ਗਿਆਨ ਅਤੇ ਸਿੱਖਣ ਦੀਆਂ ਘਾਟਾਂ ਪਛਾਣਨਾ",options:["ਪਹਿਲਾਂ ਤੋਂ ਮੌਜੂਦ ਗਿਆਨ ਅਤੇ ਸਿੱਖਣ ਦੀਆਂ ਘਾਟਾਂ ਪਛਾਣਨਾ","ਅੰਤਿਮ grade ਦੇਣਾ","ਸਕੂਲਾਂ ਦੀ ranking ਕਰਨਾ","ਰੋਜ਼ ਦੀ ਹਾਜ਼ਰੀ ਦਰਜ ਕਰਨਾ"],why:"Diagnostic ਜਾਣਕਾਰੀ ਮੌਜੂਦਾ ਸਿੱਖਣ ਦੀਆਂ ਲੋੜਾਂ ਮੁਤਾਬਕ ਯੋਜਨਾ ਬਣਾਉਣ ਵਿੱਚ ਮਦਦ ਕਰਦੀ ਹੈ।"}
    ]
  },
  hinglish:{
    english:[
      {stem:"'Prudent' ka synonym choose karein.",why:"Prudent person care aur achhe judgement se kaam karta hai."},
      {stem:"'Scarce' ka antonym choose karein.",why:"Scarce ka matlab kam available; abundant ka matlab plentiful hai."},
      {stem:"Blank fill karein: Each of the candidates ___ a valid ID.",why:"Each ke saath singular verb use hoti hai."},
      {stem:"Blank fill karein: She has lived here ___ 2020.",why:"Time ke starting point ke saath since use karein."},
      {stem:"Correct spelling wala word choose karein.",why:"Accommodation mein do c aur do m hote hain."},
      {stem:"'At the eleventh hour' idiom ka meaning kya hai?",why:"Is idiom ka matlab last possible moment par hota hai."},
      {stem:"'They approved the proposal.' ka correct passive form choose karein.",why:"Singular subject aur simple past ke liye was plus past participle use karein."},
      {stem:"Blank fill karein: Neither of these solutions ___ suitable.",why:"Is sentence mein Neither ko singular maana jata hai."},
      {stem:"'Diligent' ke closest meaning wala word choose karein.",why:"Diligent us person ke liye hai jo mehnat aur care se kaam karta hai."}
    ],
    gk:[
      {stem:"Untouchability ko kaunsa Article abolish karta hai?",answer:"Article 17",options:["Article 17","Article 14","Article 19","Article 21"],why:"Article 17 untouchability ko abolish karta hai."},
      {stem:"Union aur states ke beech kuch tax revenue baantne ki recommendation kaunsi body karti hai?",answer:"Finance Commission",options:["Finance Commission","Election Commission","NITI Aayog","Comptroller and Auditor General"],why:"Finance Commission, Constitution ke Article 280 ke tahat banaya jata hai."},
      {stem:"Battle of Plassey kis saal ladi gayi thi?",answer:"1757",options:["1757","1764","1857","1707"],why:"Plassey 1757 mein ladi gayi thi. Battle of Buxar uske baad 1764 mein hui."},
      {stem:"Deccan Plateau mein cotton ugane ke liye kaunsi soil suitable hai?",answer:"Black soil",options:["Black soil","Laterite soil","Desert soil","Mountain soil"],why:"Black soil moisture rok kar rakhti hai aur cotton ke liye suitable hai."},
      {stem:"Dandi March kahan end hua tha?",answer:"Dandi",options:["Dandi","Surat","Champaran","Wardha"],why:"March coastal village Dandi mein end hua tha."},
      {stem:"Parliament ke kis House mein Money Bill introduce ho sakta hai?",answer:"Lok Sabha",options:["Lok Sabha","Rajya Sabha","Kisi bhi House mein","Joint sitting mein"],why:"Money Bill Lok Sabha mein introduce hota hai."},
      {stem:"Kaunsi river rift valley se hokar Arabian Sea mein girti hai?",answer:"Narmada",options:["Narmada","Godavari","Mahanadi","Kaveri"],why:"Narmada rift valley se west ki taraf flow karti hai."},
      {stem:"Constitution ki recognised languages kaunsi Schedule mein listed hain?",answer:"Eighth Schedule",options:["Eighth Schedule","Fifth Schedule","Seventh Schedule","Tenth Schedule"],why:"Eighth Schedule mein recognised languages ki list hai."}
    ],
    science:[
      {stem:"Human cell mein aerobic ATP production ka main site kaunsa organelle hai?",answer:"Mitochondrion",options:["Mitochondrion","Golgi apparatus","Ribosome","Lysosome"],why:"Mitochondria oxidative phosphorylation se ATP produce karte hain."},
      {stem:"Electrical resistance ki SI unit kya hai?",answer:"Ohm",options:["Ohm","Volt","Ampere","Joule"],why:"Ohm resistance ko measure karta hai."},
      {stem:"Photosynthesis ke dauran plants kaunsi gas release karte hain?",answer:"Oxygen",options:["Oxygen","Nitrogen","Hydrogen","Methane"],why:"Light reactions mein water split hone se oxygen release hoti hai."},
      {stem:"Myopia ko correct karne ke liye kaunsa lens use hota hai?",answer:"Concave lens",options:["Concave lens","Convex lens","Sirf bifocal lens","Plane glass"],why:"Concave lens light ko diverge karta hai, jisse image retina par focus hoti hai."},
      {stem:"Kaunsi blood cells mainly oxygen transport karti hain?",answer:"Red blood cells",options:["Red blood cells","Platelets","Neutrophils","Lymphocytes"],why:"Red blood cells ka haemoglobin oxygen se bind karta hai."},
      {stem:"25°C par pure water ka pH kya hota hai?",answer:"7",options:["7","1","5","14"],why:"25°C par pure water neutral hota hai aur uska pH 7 hota hai."}
    ],
    teaching:[
      {stem:"Students ke seekhte waqt teacher ko instruction adapt karne mein kaunsa assessment help karta hai?",answer:"Formative assessment",options:["Formative assessment","Final certification","Entrance screening","Annual grading"],why:"Formative assessment turant teaching changes ke liye evidence deta hai."},
      {stem:"Teaching mein scaffolding kya hoti hai?",answer:"Temporary support jo dheere-dheere hata di jati hai",options:["Temporary support jo dheere-dheere hata di jati hai","Sabke liye same homework","Final exam score","Feedback ke bina memorising"],why:"Scaffolding learners ko independent banne ki taraf support karti hai."},
      {stem:"Low vision wale student ke liye reading task accessible banane ka practical tareeka kya hai?",answer:"Large-print ya accessible digital copy dena",options:["Large-print ya accessible digital copy dena","Learning objective hata dena","Dusre student se test dilwana","Chhoti handwriting required karna"],why:"Accessible format student ko wahi reading task karne deta hai."},
      {stem:"Kaunsa feedback student ko clear next step batata hai?",answer:"Specific next step batane wala feedback",options:["Specific next step batane wala feedback","Sirf rank dena","Generic compliment dena","Course ke end mein dena"],why:"Specific next step batata hai ki improvement kaise karni hai."},
      {stem:"Rubric learners ko kya batata hai?",answer:"Criteria aur performance levels",options:["Criteria aur performance levels","Sirf deadline","Class attendance list","Chapters ka order"],why:"Rubric batata hai kya assess hoga aur alag levels kaise dikhte hain."},
      {stem:"Diagnostic assessment ka purpose kya hai?",answer:"Pehle se maujood knowledge aur learning gaps identify karna",options:["Pehle se maujood knowledge aur learning gaps identify karna","Final grade assign karna","Schools rank karna","Daily attendance track karna"],why:"Diagnostic evidence ke basis par learning needs ke hisaab se plan banate hain."}
    ]
  }
};

function numeric(topic) {
  const a=rand(12,170), b=rand(3,29), c=rand(2,12);
  if(topic==="math") {
    return pick([
      {stem:`What is ${b}% of ${a*10}?`,answer:a*b/10,why:`${a*10} × ${b} ÷ 100 = ${a*b/10}.`,locales:{
        hi:{stem:`${a*10} का ${b}% कितना है?`,why:`${a*10} × ${b} ÷ 100 = ${a*b/10}।`},
        pa:{stem:`${a*10} ਦਾ ${b}% ਕਿੰਨਾ ਹੈ?`,why:`${a*10} × ${b} ÷ 100 = ${a*b/10}।`},
        hinglish:{stem:`${a*10} ka ${b}% kitna hai?`,why:`${a*10} × ${b} ÷ 100 = ${a*b/10}.`}
      }},
      {stem:`Find the simple interest on ₹${a*100} at ${b}% per annum for ${c} years.`,answer:a*b*c,why:`Simple interest = principal × annual rate × years ÷ 100 = ₹${a*b*c}.`,locales:{
        hi:{stem:`₹${a*100} पर ${b}% वार्षिक दर से ${c} वर्षों का साधारण ब्याज निकालें।`,why:`साधारण ब्याज = मूलधन × वार्षिक दर × वर्ष ÷ 100 = ₹${a*b*c}।`},
        pa:{stem:`₹${a*100} ਉੱਤੇ ${b}% ਸਾਲਾਨਾ ਦਰ ਨਾਲ ${c} ਸਾਲਾਂ ਦਾ ਸਧਾਰਨ ਵਿਆਜ ਕੱਢੋ।`,why:`ਸਧਾਰਨ ਵਿਆਜ = ਮੂਲ ਰਕਮ × ਸਾਲਾਨਾ ਦਰ × ਸਾਲ ÷ 100 = ₹${a*b*c}।`},
        hinglish:{stem:`₹${a*100} par ${b}% yearly rate se ${c} years ka simple interest nikalein.`,why:`Simple interest = principal × yearly rate × years ÷ 100 = ₹${a*b*c}.`}
      }},
      {stem:`A train covers ${a*b} km in ${b} hours at constant speed. Find its speed in km/h.`,answer:a,why:`Speed = distance ÷ time = ${a*b} ÷ ${b} = ${a} km/h.`,locales:{
        hi:{stem:`एक ट्रेन ${b} घंटे में ${a*b} km चलती है। उसकी गति km/h में निकालें।`,why:`गति = दूरी ÷ समय = ${a*b} ÷ ${b} = ${a} km/h।`},
        pa:{stem:`ਇੱਕ ਰੇਲਗੱਡੀ ${b} ਘੰਟਿਆਂ ਵਿੱਚ ${a*b} km ਤੈਅ ਕਰਦੀ ਹੈ। ਇਸਦੀ ਗਤੀ km/h ਵਿੱਚ ਕੱਢੋ।`,why:`ਗਤੀ = ਦੂਰੀ ÷ ਸਮਾਂ = ${a*b} ÷ ${b} = ${a} km/h।`},
        hinglish:{stem:`Ek train ${b} hours mein ${a*b} km chalti hai. Speed km/h mein nikalein.`,why:`Speed = distance ÷ time = ${a*b} ÷ ${b} = ${a} km/h.`}
      }},
      {stem:`Find the mean of ${a}, ${a+b} and ${a+2*b}.`,answer:a+b,why:`Their sum is ${3*(a+b)}. Divide by 3 to get ${a+b}.`,locales:{
        hi:{stem:`${a}, ${a+b} और ${a+2*b} का औसत निकालें।`,why:`इनका योग ${3*(a+b)} है। औसत के लिए इसे 3 से भाग दें: ${a+b}।`},
        pa:{stem:`${a}, ${a+b} ਅਤੇ ${a+2*b} ਦਾ ਔਸਤ ਕੱਢੋ।`,why:`ਇਨ੍ਹਾਂ ਦਾ ਜੋੜ ${3*(a+b)} ਹੈ। ਔਸਤ ਲਈ ਇਸਨੂੰ 3 ਨਾਲ ਭਾਗ ਦਿਓ: ${a+b}।`},
        hinglish:{stem:`${a}, ${a+b} aur ${a+2*b} ka mean nikalein.`,why:`Inka sum ${3*(a+b)} hai. Mean ke liye 3 se divide karein: ${a+b}.`}
      }},
      {stem:`An item costs ₹${a*100}. Its price increases by ${b}% and then decreases by ${b}%. What is the final price in rupees?`,answer:Math.round((a*100-a*b*b/100)*100)/100,why:`Multiply the original price by (1 + ${b}/100) and (1 − ${b}/100).`,locales:{
        hi:{stem:`एक वस्तु की कीमत ₹${a*100} है। पहले ${b}% बढ़ती है, फिर ${b}% घटती है। अंतिम कीमत क्या होगी?`,why:`मूल कीमत को (1 + ${b}/100) और (1 − ${b}/100) से गुणा करें।`},
        pa:{stem:`ਇੱਕ ਚੀਜ਼ ਦੀ ਕੀਮਤ ₹${a*100} ਹੈ। ਪਹਿਲਾਂ ${b}% ਵਧਦੀ ਹੈ, ਫਿਰ ${b}% ਘਟਦੀ ਹੈ। ਅੰਤਿਮ ਕੀਮਤ ਕੀ ਹੋਵੇਗੀ?`,why:`ਮੂਲ ਕੀਮਤ ਨੂੰ (1 + ${b}/100) ਅਤੇ (1 − ${b}/100) ਨਾਲ ਗੁਣਾ ਕਰੋ।`},
        hinglish:{stem:`Ek item ki price ₹${a*100} hai. Pehle ${b}% badhti hai, phir ${b}% ghat-ti hai. Final price kya hogi?`,why:`Original price ko (1 + ${b}/100) aur (1 − ${b}/100) se multiply karein.`}
      }}
    ]);
  }
  return pick([
    {stem:`Find the next term: ${a}, ${a+b}, ${a+2*b}, ${a+3*b}, ?`,answer:a+4*b,why:`Each term increases by ${b}.`,locales:{
      hi:{stem:`अगला पद निकालें: ${a}, ${a+b}, ${a+2*b}, ${a+3*b}, ?`,why:`हर पद में ${b} की वृद्धि होती है।`},
      pa:{stem:`ਅਗਲਾ ਪਦ ਲੱਭੋ: ${a}, ${a+b}, ${a+2*b}, ${a+3*b}, ?`,why:`ਹਰ ਪਦ ਵਿੱਚ ${b} ਦਾ ਵਾਧਾ ਹੁੰਦਾ ਹੈ।`},
      hinglish:{stem:`Next term nikalein: ${a}, ${a+b}, ${a+2*b}, ${a+3*b}, ?`,why:`Har term mein ${b} ka increase hota hai.`}
    }},
    {stem:`Find the next term: ${a}, ${a+b}, ${a+b+c}, ${a+2*b+c}, ${a+2*b+2*c}, ?`,answer:a+3*b+2*c,why:`The increments alternate between ${b} and ${c}.`,locales:{
      hi:{stem:`अगला पद निकालें: ${a}, ${a+b}, ${a+b+c}, ${a+2*b+c}, ${a+2*b+2*c}, ?`,why:`वृद्धियाँ बारी-बारी से ${b} और ${c} हैं।`},
      pa:{stem:`ਅਗਲਾ ਪਦ ਲੱਭੋ: ${a}, ${a+b}, ${a+b+c}, ${a+2*b+c}, ${a+2*b+2*c}, ?`,why:`ਵਾਧੇ ਵਾਰੀ-ਵਾਰੀ ${b} ਅਤੇ ${c} ਹਨ।`},
      hinglish:{stem:`Next term nikalein: ${a}, ${a+b}, ${a+b+c}, ${a+2*b+c}, ${a+2*b+2*c}, ?`,why:`Increments bari-bari ${b} aur ${c} hain.`}
    }},
    {stem:`A student is at position ${b} from the front and position ${c} from the back. How many students are in the line?`,answer:b+c-1,why:`Add the two ranks and subtract 1 because the same student was counted twice.`,locales:{
      hi:{stem:`एक विद्यार्थी आगे से ${b}वें और पीछे से ${c}वें स्थान पर है। पंक्ति में कुल कितने विद्यार्थी हैं?`,why:`दोनों स्थान जोड़ें और 1 घटाएँ, क्योंकि वही विद्यार्थी दो बार गिना गया है।`},
      pa:{stem:`ਇੱਕ ਵਿਦਿਆਰਥੀ ਅੱਗੇ ਤੋਂ ${b}ਵੇਂ ਅਤੇ ਪਿੱਛੇ ਤੋਂ ${c}ਵੇਂ ਸਥਾਨ 'ਤੇ ਹੈ। ਕਤਾਰ ਵਿੱਚ ਕੁੱਲ ਕਿੰਨੇ ਵਿਦਿਆਰਥੀ ਹਨ?`,why:`ਦੋਵੇਂ ਸਥਾਨ ਜੋੜੋ ਅਤੇ 1 ਘਟਾਓ, ਕਿਉਂਕਿ ਉਹੀ ਵਿਦਿਆਰਥੀ ਦੋ ਵਾਰ ਗਿਣਿਆ ਗਿਆ ਹੈ।`},
      hinglish:{stem:`Ek student aage se ${b}th aur peeche se ${c}th position par hai. Line mein total kitne students hain?`,why:`Dono ranks add karke 1 subtract karein, kyunki same student do baar count hua.`}
    }},
    {stem:`You walk ${a+b} m east, then ${b} m west, then ${c} m east. How far east of your starting point are you?`,answer:a+c,why:`East is positive. Add ${a+b} − ${b} + ${c}.`,locales:{
      hi:{stem:`आप ${a+b} m पूर्व, फिर ${b} m पश्चिम और फिर ${c} m पूर्व चलते हैं। शुरुआती स्थान से कितनी दूर पूर्व में हैं?`,why:`पूर्व को धनात्मक मानें: ${a+b} − ${b} + ${c}।`},
      pa:{stem:`ਤੁਸੀਂ ${a+b} m ਪੂਰਬ, ਫਿਰ ${b} m ਪੱਛਮ ਅਤੇ ਫਿਰ ${c} m ਪੂਰਬ ਵੱਲ ਤੁਰਦੇ ਹੋ। ਸ਼ੁਰੂਆਤੀ ਥਾਂ ਤੋਂ ਕਿੰਨੀ ਦੂਰ ਪੂਰਬ ਵੱਲ ਹੋ?`,why:`ਪੂਰਬ ਨੂੰ ਧਨਾਤਮਕ ਮੰਨੋ: ${a+b} − ${b} + ${c}।`},
      hinglish:{stem:`Aap ${a+b} m east, phir ${b} m west, phir ${c} m east chalte hain. Start se kitni door east mein hain?`,why:`East ko positive lein: ${a+b} − ${b} + ${c}.`}
    }},
    {stem:`Find the next term: ${a}, ${a+c}, ${a+3*c}, ${a+6*c}, ?`,answer:a+10*c,why:`The increments are ${c}, ${2*c}, ${3*c}, then ${4*c}.`,locales:{
      hi:{stem:`अगला पद निकालें: ${a}, ${a+c}, ${a+3*c}, ${a+6*c}, ?`,why:`अंतर ${c}, ${2*c}, ${3*c}, फिर ${4*c} हैं।`},
      pa:{stem:`ਅਗਲਾ ਪਦ ਲੱਭੋ: ${a}, ${a+c}, ${a+3*c}, ${a+6*c}, ?`,why:`ਫਰਕ ${c}, ${2*c}, ${3*c}, ਫਿਰ ${4*c} ਹਨ।`},
      hinglish:{stem:`Next term nikalein: ${a}, ${a+c}, ${a+3*c}, ${a+6*c}, ?`,why:`Increments ${c}, ${2*c}, ${3*c}, phir ${4*c} hain.`}
    }}
  ]);
}
function createQuestion(topic, used) {
  let stem,answer,options,why,locales={};
  if (banks[topic]) {
    const available=banks[topic].filter(row=>!used.has(row[0]));
    const row=pick(available.length ? available : banks[topic]);
    const [question,correct,distractors,explanation]=row;
    const bankIndex=banks[topic].indexOf(row);
    const baseOptions=[correct,...distractors.split("|")];
    const order=shuffle(baseOptions.map((_,index)=>index));
    stem=question;
    answer=correct;
    why=explanation;
    options=order.map(index=>baseOptions[index]);
    questionLanguages.forEach(([code])=>{
      const translation=bankTranslations[code]?.[topic]?.[bankIndex];
      if(translation) {
        const translatedOptions=translation.options||baseOptions;
        locales[code]={
          stem:translation.stem||question,
          answer:translation.answer||correct,
          why:translation.why||explanation,
          options:order.map(index=>translatedOptions[index])
        };
      }
    });
  } else {
    let question;
    for (let attempt=0;attempt<40;attempt++) {
      question=numeric(topic);
      ({stem,answer,why}=question);
      if(!used.has(stem)) break;
    }
    options=shuffle([answer,answer+rand(1,4),answer+rand(5,9),answer+rand(10,20)]).map(String);
    answer=String(answer);
    questionLanguages.forEach(([code])=>{
      const translation=question.locales?.[code];
      locales[code]={
        stem:translation?.stem||stem,
        answer,
        why:translation?.why||why,
        options
      };
    });
  }
  used.add(stem);
  return {topic,stem,answer,options,why,locales};
}

const $=id=>document.getElementById(id);
const home=$("home"), workspace=$("workspace");
let mode="practice", filter="All", interviewFilter="All", active=null, clock=null, interviewClock=null, interviewPractice=null, interviewMock=null, modeSwitchTimer=null, questionLanguage="en";
let records=[];
try {
  const savedLanguage=localStorage.getItem("exammantra-question-language");
  if(questionLanguages.some(([code])=>code===savedLanguage)) questionLanguage=savedLanguage;
  const saved=localStorage.getItem("exammantra-progress");
  const mitra=localStorage.getItem("exammitra-progress");
  const legacy=localStorage.getItem("examsetu-progress");
  records=JSON.parse(saved ?? mitra ?? legacy) || [];
  if(saved===null) {
    const previous=mitra ?? legacy;
    if(previous!==null) localStorage.setItem("exammantra-progress",previous);
  }
} catch {}
const practiceStats=()=>records.filter(row=>row.type==="practice");
const mocks=()=>records.filter(row=>row.type==="mock");
// Server accounts are used whenever the page is served by the Exam Crack Node server with a database.
// Opening index.html directly keeps the original browser-only test accounts.
let serverAccounts=false, currentLearner=null, syncTimer=null, syncInFlight=null, authReady=Promise.resolve(), pendingStudyMode=null;
let publicSettings={announcement:"",maintenanceMode:false,modes:{practice:true,mock:true,interview:true}};
const pendingSyncPrefix="exammantra-pending-sync:";
function newClientId() {
  if(globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,12);
}
function pendingSyncKey() {
  return currentLearner?pendingSyncPrefix+currentLearner.id:null;
}
function readPendingSync() {
  try {
    const key=pendingSyncKey();
    const saved=key?JSON.parse(localStorage.getItem(key)||"[]"):[];
    return Array.isArray(saved)?saved:[];
  } catch { return []; }
}
function writePendingSync(pending) {
  const key=pendingSyncKey();
  if(!key) return;
  try {
    if(pending.length) localStorage.setItem(key,JSON.stringify(pending.slice(-2000)));
    else localStorage.removeItem(key);
  } catch {}
}
async function learnerApi(path,body,options={}) {
  const response=await fetch(path,{
    method:body?"POST":"GET",
    credentials:"same-origin",
    headers:body?{"Content-Type":"application/json"}:{},
    body:body?JSON.stringify(body):undefined,
    keepalive:options.keepalive===true
  });
  let data={};
  try { data=await response.json(); } catch {}
  if(!response.ok) {
    const error=new Error(data.error||"The server could not complete the request. Please try again.");
    error.status=response.status;
    throw error;
  }
  return data;
}
function flushSync(options={}) {
  clearTimeout(syncTimer);
  if(!serverAccounts||!currentLearner) return Promise.resolve();
  if(syncInFlight) return syncInFlight.then(()=>readPendingSync().length?flushSync(options):undefined);
  const pending=readPendingSync();
  if(!pending.length) return Promise.resolve();
  const batch=pending.slice(0,200);
  syncInFlight=learnerApi("/api/learner/activity",{records:batch},options)
    .then(result=>{
      const synced=new Set(result.synced||[]);
      writePendingSync(readPendingSync().filter(record=>!synced.has(record.clientId)));
    })
    .catch(error=>{
      if(error.status===401) returnToLanding("Your session has ended. Log in again — unsynced progress will upload after you sign in.");
    })
    .finally(()=>{syncInFlight=null;});
  return syncInFlight.then(()=>{
    if(readPendingSync().length&&pending.length>batch.length) return flushSync(options);
  });
}
function scheduleSync() {
  clearTimeout(syncTimer);
  syncTimer=window.setTimeout(()=>flushSync(),1500);
}
function mergeRecords(serverRecords) {
  const known=new Set(serverRecords.map(record=>record.clientId));
  return [...serverRecords,...readPendingSync().filter(record=>!known.has(record.clientId))]
    .sort((a,b)=>String(a.recordedAt).localeCompare(String(b.recordedAt)));
}
function save(record) {
  const entry={...record,clientId:newClientId(),recordedAt:new Date().toISOString()};
  records.push(entry);
  if(serverAccounts) {
    writePendingSync([...readPendingSync(),entry]);
    scheduleSync();
    return;
  }
  try { localStorage.setItem("exammantra-progress",JSON.stringify(records)); } catch {}
}
document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState==="hidden") flushSync({keepalive:true});
});
window.addEventListener("online",()=>flushSync());
function studyBlockedMessage(kind) {
  if(publicSettings.maintenanceMode) return "Exam Crack is under scheduled maintenance. Study tools are paused for a short while — please check back soon.";
  if(kind&&publicSettings.modes[kind]===false) {
    const label={practice:"Preparation",mock:"Mock Test",interview:"Interview"}[kind];
    return `${label} is temporarily unavailable. Please try another study mode.`;
  }
  return "";
}
function studyAllowed(kind) {
  const message=studyBlockedMessage(kind);
  if(!message) return true;
  showSiteNotice(message,"warning");
  return false;
}
function showSiteNotice(message,tone) {
  let notice=$("siteNotice");
  if(!notice) {
    notice=document.createElement("div");
    notice.id="siteNotice";
    notice.setAttribute("role","status");
    document.body.prepend(notice);
  }
  notice.className=`site-notice ${tone||"info"}`;
  notice.hidden=!message;
  notice.textContent=message||"";
}
let refreshTestimonialCarousel=()=>{};
function applyPublicSettings(settings) {
  publicSettings=settings;
  const message=settings.maintenanceMode
    ?"Exam Crack is under scheduled maintenance. Study tools are paused for a short while — please check back soon."
    :settings.announcement;
  showSiteNotice(message,settings.maintenanceMode?"warning":"info");
  [["practice","practiceTab"],["mock","mockTab"],["interview","interviewTab"]].forEach(([key,id])=>{
    const tab=$(id);
    if(tab) tab.hidden=settings.modes[key]===false;
  });
  document.querySelectorAll("[data-footer-mode]").forEach(link=>{
    link.hidden=settings.modes[link.dataset.footerMode]===false;
  });
  if(settings.modes[mode]===false&&document.body.classList.contains("authenticated")) {
    const next=["practice","mock","interview"].find(key=>settings.modes[key]!==false);
    if(next) {
      mode=next;
      updateModeContent();
    }
  }
}
async function loadPublicSettings() {
  if(!location.protocol.startsWith("http")) return;
  try {
    const response=await fetch("/api/public-settings",{cache:"no-cache"});
    if(!response.ok) throw new Error(`Public settings request failed with HTTP ${response.status}.`);
    const settings=await response.json();
    applyPublicSettings(settings);
    renderLandingTestimonials(settings.testimonials);
  } catch(error) {
    console.error("[public-settings] Could not load public settings:",error);
  }
}
function add(parent, tag, value, className) {
  const el=document.createElement(tag);
  if(value!==undefined) el.textContent=value;
  if(className) el.className=className;
  parent.append(el);
  return el;
}
function renderLandingTestimonials(testimonials) {
  const entries=Array.isArray(testimonials)?testimonials.slice(0,6).filter(entry=>
    entry&&typeof entry.name==="string"&&entry.name.trim()
    &&typeof entry.exam==="string"&&entry.exam.trim()
    &&typeof entry.quote==="string"&&entry.quote.trim()
    &&typeof entry.image==="string"&&/^\/assets\/testimonials\/[A-Za-z0-9][A-Za-z0-9_-]{0,49}\.(?:png|jpe?g|webp)$/i.test(entry.image)
  ):[];
  if(!entries.length) return;

  const section=document.querySelector(".landing-testimonials");
  const eyebrow=document.querySelector(".landing-testimonials .landing-section-heading .eyebrow");
  const title=$("landingTestimonialsTitle");
  const description=document.querySelector(".landing-testimonials .landing-section-heading>p:last-child");
  const track=$("landingTestimonialTrack");
  const carousel=$("landingTestimonialCarousel");
  if(!section||!eyebrow||!title||!description||!track||!carousel) return;
  eyebrow.textContent="LEARNER STORIES";
  title.textContent="Hear from learners preparing for what’s next.";
  description.textContent="Shared with permission by learners using Exam Crack for their preparation.";
  carousel.setAttribute("aria-label","Learner testimonials");
  $("testimonialPagination").setAttribute("aria-label","Choose a page of learner testimonials");
  $("testimonialPrevious").setAttribute("aria-label","Previous testimonials");
  $("testimonialNext").setAttribute("aria-label","Next testimonials");
  track.replaceChildren(...entries.map((entry,index)=>{
    const card=document.createElement("article");
    card.className="landing-testimonial-card";
    card.setAttribute("role","group");
    card.setAttribute("aria-roledescription","slide");
    card.setAttribute("aria-label",`Testimonial ${index+1} of ${entries.length}`);

    const top=add(card,"div",undefined,"testimonial-card-top");
    add(top,"span",String(index+1).padStart(2,"0"),"highlight-number").setAttribute("aria-hidden","true");
    add(top,"span",entry.exam.trim(),"highlight-category");
    add(card,"blockquote",entry.quote.trim());

    const footer=add(card,"footer");
    const avatar=add(footer,"img",undefined,"testimonial-avatar");
    avatar.src=entry.image;
    avatar.alt="";
    avatar.loading="lazy";
    avatar.addEventListener("error",()=>{
      const fallback=document.createElement("span");
      fallback.className="testimonial-avatar-fallback";
      fallback.textContent=entry.name.trim().charAt(0).toUpperCase();
      avatar.replaceWith(fallback);
    },{once:true});
    const identity=add(footer,"span");
    add(identity,"strong",entry.name.trim());
    add(identity,"small",entry.exam.trim());
    return card;
  }));
  section.hidden=false;
  refreshTestimonialCarousel();
}
const svgNamespace="http://www.w3.org/2000/svg";
const iconPaths={
  "arrow-right":"M7 17 17 7M8 7h9v9",
  "arrow-left":"M19 12H5m7 7-7-7 7-7",
  interview:"M3 8h18v12H3zM8 8V5h8v3M3 12h18M10 12v2h4v-2"
};
function svgIcon(name) {
  const svg=document.createElementNS(svgNamespace,"svg");
  svg.setAttribute("viewBox","0 0 24 24");
  svg.setAttribute("aria-hidden","true");
  svg.classList.add("button-icon");
  const path=document.createElementNS(svgNamespace,"path");
  path.setAttribute("d",iconPaths[name]);
  svg.append(path);
  return svg;
}
// Every action button carries the round arrow badge; pass iconName false for chips,
// and answer choices (style "choice") never get one.
function button(parent,label,callback,style,iconName=String(style||"").split(" ").includes("choice")?undefined:"arrow-right") {
  const el=add(parent,"button",undefined,style);
  if(iconName) {
    el.classList.add("has-icon","arrow-btn");
    add(el,"span",label,"button-label");
    const icon=svgIcon(iconName);
    if(iconName==="arrow-left") {
      el.classList.add("icon-left");
      el.prepend(icon);
    }
    else el.append(icon);
  } else add(el,"span",label,"button-label");
  el.type="button";
  el.onclick=callback;
  return el;
}
function animateActionLabels(root=document) {
  root.querySelectorAll("button,a").forEach(control=>{
    [...control.childNodes].forEach(node=>{
      if(node.nodeType!==Node.TEXT_NODE||!node.textContent.trim()) return;
      node.replaceWith(add(control,"span",node.textContent.trim(),"button-label"));
    });
  });
  document.querySelectorAll(".brand>span:last-child,#progressBtn>span:last-child,.bar nav button>span")
    .forEach(label=>label.classList.add("button-label"));
}
const testAccountsKey="exammantra-test-accounts";
const testSessionKey="exammantra-test-session";
const newsletterKey="exammantra-test-newsletter";
const passwordIterations=120000;
function readTestAccounts() {
  const raw=localStorage.getItem(testAccountsKey);
  if(raw===null) return [];
  const saved=JSON.parse(raw);
  if(saved?.format!=="exammantra-test-accounts"||saved.version!==1||!Array.isArray(saved.accounts)
    ||saved.accounts.some(account=>typeof account?.email!=="string"||typeof account.name!=="string"
      ||typeof account.salt!=="string"||typeof account.hash!=="string")) {
    throw new Error("Saved test account data is invalid.");
  }
  return saved.accounts;
}
function writeTestAccounts(accounts) {
  localStorage.setItem(testAccountsKey,JSON.stringify({
    format:"exammantra-test-accounts",
    version:1,
    accounts
  }));
}
function encodeHex(bytes) {
  return Array.from(bytes,byte=>byte.toString(16).padStart(2,"0")).join("");
}
async function passwordHash(password,saltHex) {
  if(!globalThis.crypto?.subtle||!globalThis.crypto?.getRandomValues) {
    throw new Error("Secure password hashing is unavailable. Open this page in a modern browser over localhost.");
  }
  const salt=saltHex
    ?Uint8Array.from(saltHex.match(/.{2}/g)||[],byte=>parseInt(byte,16))
    :globalThis.crypto.getRandomValues(new Uint8Array(16));
  const key=await globalThis.crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
  const bits=await globalThis.crypto.subtle.deriveBits({
    name:"PBKDF2",
    hash:"SHA-256",
    salt,
    iterations:passwordIterations
  },key,256);
  return {salt:encodeHex(salt),hash:encodeHex(new Uint8Array(bits))};
}
function equalHex(first,second) {
  if(first.length!==second.length) return false;
  let difference=0;
  for(let index=0;index<first.length;index++) difference|=first.charCodeAt(index)^second.charCodeAt(index);
  return difference===0;
}
function updateAuthMessage(id,message) {
  $(id).textContent=message;
}
function showAuthForm(view) {
  const signup=view==="signup";
  $("signupForm").hidden=!signup;
  $("loginForm").hidden=signup;
  $("signupSwitch").hidden=!signup;
  $("loginSwitch").hidden=signup;
  $("welcomeFormTitle").textContent=signup?"Start with an account":"Welcome back";
  $("welcomeFormIntro").textContent=serverAccounts
    ?(signup
      ?"Create your free account to unlock preparation, mocks and interviews."
      :"Log in to continue where you left off — your progress follows your account.")
    :(signup
      ?"Create a local test account to unlock preparation, mocks and interviews."
      :"Log in with the account saved in this browser to continue studying.");
  updateAuthMessage("signupMessage","");
  updateAuthMessage("loginMessage","");
}
function openAuthDialog(view) {
  showAuthForm(view);
  const dialog=$("welcomeAuthPanel");
  if(!dialog.open) dialog.showModal();
  const firstInput=dialog.querySelector(`${view==="signup"?"#signupForm":"#loginForm"} input`);
  firstInput?.focus();
}
function enterStudyApp(account) {
  const dialog=$("welcomeAuthPanel");
  if(dialog.open) dialog.close();
  if(pendingStudyMode && publicSettings.modes[pendingStudyMode]!==false) mode=pendingStudyMode;
  pendingStudyMode=null;
  document.body.classList.add("authenticated");
  [$("practiceTab"),$("mockTab"),$("interviewTab")].forEach(tab=>{
    tab.setAttribute("aria-pressed",String(tab.id===`${mode}Tab`));
  });
  $("landing").hidden=true;
  home.hidden=false;
  $("headerLogin").hidden=true;
  $("headerSignup").hidden=true;
  $("accountGreeting").hidden=false;
  $("accountGreeting").textContent=account.name;
  $("logoutBtn").hidden=false;
  updateModeContent();
  if(publicSettings.modes[mode]===false) applyPublicSettings(publicSettings);
}
function returnToLanding(message) {
  if(serverAccounts) {
    clearTimeout(syncTimer);
    currentLearner=null;
    records=[];
  }
  const dialog=$("welcomeAuthPanel");
  if(dialog.open) dialog.close();
  document.body.classList.remove("authenticated");
  [$("practiceTab"),$("mockTab"),$("interviewTab")].forEach(tab=>tab.setAttribute("aria-pressed","false"));
  $("landing").hidden=false;
  home.hidden=true;
  workspace.hidden=true;
  $("headerLogin").hidden=false;
  $("headerSignup").hidden=false;
  $("accountGreeting").hidden=true;
  $("accountGreeting").textContent="";
  $("logoutBtn").hidden=true;
  showAuthForm("login");
  if(message) {
    updateAuthMessage("loginMessage",message);
    openAuthDialog("login");
    updateAuthMessage("loginMessage",message);
  }
  window.scrollTo({top:0,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
}
function startServerSession(data) {
  currentLearner=data.learner;
  records=mergeRecords(Array.isArray(data.records)?data.records:[]);
  enterStudyApp(data.learner);
  flushSync();
}
async function registerServerAccount(form) {
  const data=await learnerApi("/api/learner/register",{
    name:form.elements.name.value.trim(),
    email:form.elements.email.value.trim().toLowerCase(),
    password:form.elements.password.value
  });
  form.reset();
  startServerSession(data);
}
async function signInServerAccount(form) {
  const data=await learnerApi("/api/learner/login",{
    email:form.elements.email.value.trim().toLowerCase(),
    password:form.elements.password.value
  });
  form.reset();
  startServerSession(data);
}
async function registerTestAccount(form) {
  const messageId="signupMessage";
  updateAuthMessage(messageId,"");
  const submit=form.querySelector('button[type="submit"]');
  submit.disabled=true;
  try {
    await authReady;
    const name=form.elements.name.value.trim();
    const email=form.elements.email.value.trim().toLowerCase();
    const password=form.elements.password.value;
    if(!name) {
      updateAuthMessage(messageId,"Enter a display name to create your account.");
      return;
    }
    if(serverAccounts) {
      await registerServerAccount(form);
      return;
    }
    const accounts=readTestAccounts();
    if(accounts.some(account=>account.email===email)) {
      updateAuthMessage(messageId,"An account with this email already exists. Log in instead.");
      return;
    }
    const credentials=await passwordHash(password);
    accounts.push({name,email,...credentials});
    writeTestAccounts(accounts);
    localStorage.setItem(testSessionKey,email);
    form.reset();
    enterStudyApp({name,email});
  } catch(error) {
    if(serverAccounts) {
      updateAuthMessage(messageId,error.status?error.message:"Could not reach Exam Crack. Check your connection and try again.");
      return;
    }
    updateAuthMessage(messageId,error instanceof Error
      ?`${error.message} Your account was not created.`
      :"Unable to create the account. Your browser storage may be unavailable.");
  } finally {
    submit.disabled=false;
  }
}
async function signInTestAccount(form) {
  const messageId="loginMessage";
  updateAuthMessage(messageId,"");
  const submit=form.querySelector('button[type="submit"]');
  submit.disabled=true;
  try {
    await authReady;
    if(serverAccounts) {
      await signInServerAccount(form);
      return;
    }
    const email=form.elements.email.value.trim().toLowerCase();
    const account=readTestAccounts().find(saved=>saved.email===email);
    const password=form.elements.password.value;
    if(!account) {
      // Without the Exam Crack server (for example on GitHub Pages) accounts live only in the browser that created them.
      updateAuthMessage(messageId,"No account with this email is saved on this device. In this preview version, accounts are kept only in the browser where they were created, so please sign up here.");
      return;
    }
    const result=await passwordHash(password,account.salt);
    if(!equalHex(result.hash,account.hash)) {
      updateAuthMessage(messageId,"Email or password is incorrect. Check your details or create an account.");
      return;
    }
    localStorage.setItem(testSessionKey,email);
    form.reset();
    enterStudyApp(account);
  } catch(error) {
    if(serverAccounts) {
      updateAuthMessage(messageId,error.status?error.message:"Could not reach Exam Crack. Check your connection and try again.");
      return;
    }
    updateAuthMessage(messageId,error instanceof Error
      ?`${error.message} Please try again.`
      :"Unable to log in. Your browser storage may be unavailable.");
  } finally {
    submit.disabled=false;
  }
}
function initializeLocalAuth() {
  $("headerLogin").onclick=()=>openAuthDialog("login");
  $("headerSignup").onclick=()=>openAuthDialog("signup");
  $("welcomeCta").onclick=()=>openAuthDialog("signup");
  $("closeAuth").onclick=()=>$("welcomeAuthPanel").close();
  document.querySelectorAll("[data-landing-auth]").forEach(button=>{
    button.onclick=()=>openAuthDialog("signup");
  });
  document.querySelectorAll("[data-landing-mode]").forEach(button=>{
    button.onclick=()=>{
      pendingStudyMode=button.dataset.landingMode;
      openAuthDialog("login");
    };
  });
  $("logoutBtn").onclick=async()=>{
    if(serverAccounts) {
      const button=$("logoutBtn");
      button.disabled=true;
      try {
        await flushSync();
        await learnerApi("/api/learner/logout",{});
      } catch {} finally {
        button.disabled=false;
      }
      returnToLanding();
      return;
    }
    try {
      localStorage.removeItem(testSessionKey);
      returnToLanding();
    } catch(error) {
      updateAuthMessage("loginMessage",`Could not end the saved session: ${error.message}`);
    }
  };
  document.querySelectorAll("[data-auth-view]").forEach(button=>{
    button.onclick=()=>openAuthDialog(button.dataset.authView);
  });
  document.querySelectorAll(".auth-password-toggle").forEach(button=>{
    const input=document.getElementById(button.getAttribute("aria-controls"));
    if(!(input instanceof HTMLInputElement)) {
      console.error("Password visibility control is missing its input.");
      return;
    }
    button.addEventListener("click",()=>{
      const visible=input.type==="password";
      input.type=visible?"text":"password";
      const label=visible?"Hide password":"Show password";
      button.setAttribute("aria-pressed",String(visible));
      button.setAttribute("aria-label",label);
      button.title=label;
    });
  });
  $("signupForm").addEventListener("submit",event=>{
    event.preventDefault();
    registerTestAccount(event.currentTarget);
  });
  $("loginForm").addEventListener("submit",event=>{
    event.preventDefault();
    signInTestAccount(event.currentTarget);
  });
  authReady=restoreSession().catch(()=>{});
}
async function detectServerAccounts() {
  if(!location.protocol.startsWith("http")) return null;
  try {
    const response=await fetch("/api/learner/me",{credentials:"same-origin",cache:"no-store"});
    const data=await response.json();
    return response.ok&&data.serverAccounts===true?data:null;
  } catch { return null; }
}
async function restoreSession() {
  const server=await detectServerAccounts();
  if(server) {
    serverAccounts=true;
    const note=document.querySelector(".test-auth-note");
    if(note) note.textContent="Your account and study progress are saved securely to Exam Crack, so you can continue on any device.";
    if(server.authenticated) {
      startServerSession(server);
      return;
    }
    returnToLanding();
    return;
  }
  try {
    const email=localStorage.getItem(testSessionKey);
    if(email) {
      const account=readTestAccounts().find(saved=>saved.email===email);
      if(account) {
        enterStudyApp(account);
        return;
      }
      localStorage.removeItem(testSessionKey);
    }
    returnToLanding();
  } catch(error) {
    returnToLanding();
    updateAuthMessage("loginMessage",error instanceof Error
      ?`${error.message} Clear the test account data before continuing.`
      :"Unable to restore the saved session.");
  }
}
function initializeNewsletter() {
  $("newsletterForm").addEventListener("submit",async event=>{
    event.preventDefault();
    const form=event.currentTarget;
    const message=$("newsletterMessage");
    message.textContent="";
    await authReady;
    if(serverAccounts) {
      const email=form.elements.email.value.trim().toLowerCase();
      try {
        const result=await learnerApi("/api/newsletter",{email});
        form.reset();
        message.textContent=result.alreadySubscribed
          ?`${email} is already subscribed to study updates.`
          :`Thanks! ${email} is now subscribed to Exam Crack study updates.`;
      } catch(error) {
        message.textContent=error.status?error.message:"Could not reach Exam Crack. Please try again.";
      }
      return;
    }
    try {
      const raw=localStorage.getItem(newsletterKey);
      const saved=raw===null?[]:JSON.parse(raw);
      if(!Array.isArray(saved)||saved.some(email=>typeof email!=="string")) {
        throw new Error("Saved newsletter sign-ups are invalid.");
      }
      const email=form.elements.email.value.trim().toLowerCase();
      if(saved.includes(email)) {
        message.textContent=`${email} is already on this browser's study-updates list.`;
        return;
      }
      saved.push(email);
      localStorage.setItem(newsletterKey,JSON.stringify(saved));
      form.reset();
      message.textContent=`Thanks! ${email} is signed up on this device. No email was sent.`;
    } catch(error) {
      message.textContent=error instanceof Error
        ?`Could not save your sign-up: ${error.message}`
        :"Could not save your sign-up in this browser.";
    }
  });
}
function localizedQuestion(question) {
  return question.locales?.[questionLanguage]||question;
}
function questionLanguageControl(parent,onChange,topic) {
  const available=topic&&banks[topic]
    ?questionLanguages.filter(([code])=>code==="en"||bankTranslations[code]?.[topic])
    :questionLanguages;
  if(available.length===1) {
    add(parent,"p","This question is provided in English.","language-unavailable");
    return;
  }
  const label=add(parent,"label",undefined,"language-control");
  const labelText=add(label,"span",questionUi[questionLanguage].language);
  const select=add(label,"select");
  select.setAttribute("aria-label",questionUi[questionLanguage].language);
  available.forEach(([code,name])=>{
    const option=add(select,"option",name);
    option.value=code;
  });
  select.value=questionLanguage;
  select.onchange=()=>{
    questionLanguage=select.value;
    try { localStorage.setItem("exammantra-question-language",questionLanguage); } catch {}
    const ui=questionUi[questionLanguage];
    labelText.textContent=ui.language;
    select.setAttribute("aria-label",ui.language);
    const sheet=parent.closest(".sheet");
    if(sheet) sheet.lang=languageTags[questionLanguage];
    onChange();
  };
}
function questionTopic(topic) {
  return localizedTopics[questionLanguage]?.[topic]||topics[topic];
}
function renderCatalog() {
  if(mode==="interview") {
    renderInterviewCatalog();
    return;
  }
  const filters=$("filters"), grid=$("examGrid");
  filters.replaceChildren();
  grid.replaceChildren();
  filters.setAttribute("aria-label","Exam categories");
  ["All",...new Set(exams.map(exam=>exam.category))].forEach(category=>{
    const chip=button(filters,category,()=>{
      filter=category;
      renderCatalog();
      [...filters.children].find(child=>child.textContent===category).focus();
    },undefined,false);
    chip.setAttribute("aria-pressed",String(filter===category));
  });
  const term=$("search").value.toLowerCase().trim();
  const matches=exams.filter(exam=>(filter==="All" || filter===exam.category) &&
    (exam.name+" "+exam.category).toLowerCase().includes(term));
  if(!matches.length) add(grid,"p","No matching exams. Try a different name or choose All.");
  matches.forEach(exam=>{
    const card=add(grid,"article",undefined,"card");
    add(card,"span",exam.category,"tag");
    add(card,"h3",exam.name);
    add(card,"p",exam.topics.map(topic=>topics[topic]).join(" · "));
    button(card,mode==="practice"?"Open practice":"Open test",()=>openExam(exam),undefined,"arrow-right");
  });
}
function renderInterviewCatalog() {
  const filters=$("filters"), grid=$("examGrid");
  filters.replaceChildren();
  grid.replaceChildren();
  filters.setAttribute("aria-label","Interview question categories");
  ["All",...interviewCategories.map(category=>category.title)].forEach(title=>{
    const chip=button(filters,title,()=>{
      interviewFilter=title;
      renderCatalog();
      [...filters.children].find(child=>child.textContent===title).focus();
    },undefined,false);
    chip.setAttribute("aria-pressed",String(interviewFilter===title));
  });
  const term=$("search").value.toLowerCase().trim();
  const matches=interviewCategories.filter(category=>
    (interviewFilter==="All"||interviewFilter===category.title) &&
    (category.title+" "+category.description).toLowerCase().includes(term));
  if(!matches.length) add(grid,"p","No matching interview categories. Try a different search or choose All.");
  matches.forEach(category=>{
    const card=add(grid,"article",undefined,"card interview-card");
    add(card,"span",`${category.questions.length} ORIGINAL QUESTIONS`,"tag");
    add(card,"h3",category.title);
    add(card,"p",category.description);
    button(card,"Practice this category",()=>startInterviewPractice(category),undefined,"arrow-right");
  });
}
function buildInterviewHero() {
  const hero=add(home,"section",undefined,"hero interview-hero");
  hero.id="interviewHero";
  hero.hidden=true;
  hero.setAttribute("aria-labelledby","interviewHeroTitle");
  const copy=add(hero,"div",undefined,"interview-hero-copy");
  add(copy,"p","INTERVIEW PRACTICE · START TO FINISH","eyebrow");
  const title=add(copy,"h2",undefined,"hero-title");
  title.id="interviewHeroTitle";
  title.append(document.createTextNode("From first hello"));
  title.append(document.createElement("br"));
  add(title,"em","to a confident close.");
  add(copy,"p","Practise introductions, role fit, behavioural and technical questions, then finish with thoughtful questions for the interviewer.");
  add(copy,"p","Build your own truthful answers. Example responses are guides, not scripts.","interview-hero-note");
  const actions=add(copy,"div",undefined,"interview-hero-actions");
  button(actions,"Start mock interview",startInterviewMock,"primary hero-cta");
  button(actions,"Browse categories",()=>$("catalog").scrollIntoView({behavior:"smooth"}),"quiet");
  hero.append($("interviewHeroArtTemplate").content.cloneNode(true));
  home.insertBefore(hero,$("catalog"));
}
function leave() {
  if((active?.running||interviewMock?.running) && !confirm("Leave this mock? Your current attempt will be lost.")) return false;
  clearInterval(clock);
  clearInterval(interviewClock);
  active=null;
  interviewPractice=null;
  interviewMock=null;
  home.hidden=false;
  workspace.hidden=true;
  restartSlider();
  return true;
}
function updateModeContent() {
  $("practiceTab").setAttribute("aria-pressed",String(mode==="practice"));
  $("mockTab").setAttribute("aria-pressed",String(mode==="mock"));
  $("interviewTab").setAttribute("aria-pressed",String(mode==="interview"));
  $("heroSlider").hidden=mode!=="practice";
  $("mockHero").hidden=mode!=="mock";
  $("interviewHero").hidden=mode!=="interview";
  $("catalogStats").hidden=mode!=="practice";
  const heading=document.querySelector("#catalog .section-head h2");
  const eyebrow=document.querySelector("#catalog .section-head .eyebrow");
  const hint=document.querySelector("#catalog .hint");
  $("search").value="";
  if(mode==="interview") {
    eyebrow.textContent="INTERVIEW QUESTION BANK";
    heading.textContent="Practise every interview stage";
    $("search").placeholder="Search interview categories...";
    $("search").setAttribute("aria-label","Search interview categories");
    $("intro").textContent="Choose a category for guided, open-answer practice, or start a timed mock interview with questions from across the full process.";
    hint.textContent="Use examples as frameworks, not scripts. Interview responses are kept only in the current page and are not scored or saved.";
  } else {
    eyebrow.textContent="EXAM CATALOGUE";
    heading.textContent="Find your exam";
    $("search").placeholder="Search exams...";
    $("search").setAttribute("aria-label","Search exams");
    hint.textContent="Practice sets use original questions grouped by subject. Exam schedules and official test patterns are available on the recruiting bodies' websites.";
    $("intro").textContent=mode==="practice"
      ?"Pick your exam, practise at your pace, and see which topics need another round."
      :"Choose an exam to start a timed 10-question mock and review every answer after submission.";
  }
  renderCatalog();
}
function setMode(next) {
  if(!document.body.classList.contains("authenticated")) {
    if(next===mode || modeSwitchTimer!==null) {
      $("landing").hidden=true;
      home.hidden=false;
      updateModeContent();
      window.scrollTo({top:0,behavior:"instant"});
      return;
    }
    if(publicSettings.modes[next]===false) {
      studyAllowed(next);
      return;
    }
    pendingStudyMode=null;
    mode=next;
    $("landing").hidden=true;
    home.hidden=false;
    updateModeContent();
    window.scrollTo({top:0,behavior:"instant"});
    return;
  }
  if(next===mode || modeSwitchTimer!==null) return;
  if(publicSettings.modes[next]===false) {
    studyAllowed(next);
    return;
  }
  if(!leave()) return;
  const tabs=[$("practiceTab"),$("mockTab"),$("interviewTab")];
  const loader=$("modeLoader");
  clearInterval(slideTimer);
  home.classList.add("is-switching");
  home.setAttribute("aria-busy","true");
  loader.hidden=false;
  $("modeLoaderLabel").textContent=next==="mock"?"Loading mock test...":next==="interview"?"Loading interview practice...":"Loading preparation...";
  tabs.forEach(tab=>tab.disabled=true);
  modeSwitchTimer=window.setTimeout(()=>{
    mode=next;
    updateModeContent();
    tabs.forEach(tab=>tab.disabled=false);
    home.classList.remove("is-switching");
    home.removeAttribute("aria-busy");
    loader.hidden=true;
    home.classList.add("is-entering");
    window.setTimeout(()=>home.classList.remove("is-entering"),420);
    modeSwitchTimer=null;
    window.scrollTo(0,0);
    restartSlider();
  },300);
}
function startSheet(title,meta) {
  home.hidden=true;
  workspace.hidden=false;
  workspace.replaceChildren();
  const sheet=add(workspace,"div",undefined,"sheet");
  sheet.lang=languageTags[questionLanguage];
  button(sheet,mode==="interview"?"Interview categories":"Exam catalogue",()=>{if(leave()) $("search").focus();},"quiet","arrow-left");
  const banner=add(sheet,"div",undefined,`workspace-hero workspace-hero-${mode}`);
  const copy=add(banner,"div",undefined,"workspace-hero-copy");
  add(copy,"p",meta,"eyebrow");
  add(copy,"h2",title);
  const descriptions={
    practice:"Choose a topic, check each answer, and learn as you go.",
    mock:"Work against the clock, then review every answer.",
    interview:"Practise a clear, truthful answer with examples from your own experience."
  };
  add(copy,"p",descriptions[mode],"workspace-hero-description");
  const art=add(banner,"div",undefined,"workspace-hero-art");
  art.setAttribute("aria-hidden","true");
  const artSource=mode==="mock"
    ?$("mockHero").querySelector(".hero-illustration")
    :mode==="interview"
      ?$("interviewHeroArtTemplate").content.querySelector(".hero-illustration")
      :$("heroSlider").querySelector('.hero-slide[data-slide="0"] .hero-illustration');
  const illustration=artSource.cloneNode();
  illustration.classList.remove("hero-illustration");
  illustration.classList.add("workspace-hero-image");
  art.append(illustration);
  return sheet;
}
function openExam(exam) {
  if(!document.body.classList.contains("authenticated")) {
    pendingStudyMode=mode;
    openAuthDialog("signup");
    return;
  }
  if(!studyAllowed(mode)) return;
  active=null;
  window.scrollTo(0,0);
  if(mode==="practice") openPreparation(exam);
  else openMockSetup(exam);
}
function openIeltsTasks(exam) {
  const tasks=exam.name.includes("Academic")?ieltsTaskSets.academic:ieltsTaskSets.general;
  const answers=Array(tasks.length).fill("");
  let index=0;
  function render() {
    const task=tasks[index];
    const sheet=startSheet(exam.name,"OPEN-ANSWER WRITING & SPEAKING PRACTICE");
    sheet.lang="en";
    add(sheet,"p",`${task.skill} · TASK ${index+1} OF ${tasks.length}`,"tag");
    const title=add(sheet,"h3",task.title);
    title.tabIndex=-1;
    add(sheet,"p",task.prompt,"ielts-task-prompt");
    const textarea=add(sheet,"textarea",undefined,"response-field");
    textarea.rows=8;
    textarea.value=answers[index];
    textarea.placeholder="Draft your response here...";
    textarea.setAttribute("aria-label",task.title+" response");
    textarea.oninput=()=>{answers[index]=textarea.value;};
    const guide=add(sheet,"div",undefined,"answer-guide");
    add(guide,"h4","Self-check");
    add(guide,"p",task.guide);
    add(sheet,"p","Responses stay in this page only and are not scored or saved.","privacy-note");
    const actions=add(sheet,"div",undefined,"actions");
    button(actions,"Previous task",()=>{index--;render();},undefined,"arrow-left").disabled=index===0;
    if(index<tasks.length-1) button(actions,"Next task",()=>{index++;render();},"primary","arrow-right");
    else button(actions,"Finish practice",()=>{if(leave()) $("catalog").scrollIntoView({behavior:"smooth"});},"primary");
    title.focus();
  }
  render();
}
function startInterviewPractice(category) {
  if(!document.body.classList.contains("authenticated")) {
    pendingStudyMode="interview";
    openAuthDialog("signup");
    return;
  }
  if(!studyAllowed("interview")) return;
  if(!leave()) return;
  interviewPractice={category,index:0,answers:Array(category.questions.length).fill(""),showGuide:false};
  renderInterviewPractice();
}
function renderInterviewPractice() {
  const state=interviewPractice;
  const question=state.category.questions[state.index];
  const sheet=startSheet(state.category.title,"GUIDED INTERVIEW PRACTICE");
  sheet.lang="en";
  add(sheet,"p",`QUESTION ${state.index+1} OF ${state.category.questions.length}`,"tag");
  const meter=add(sheet,"progress");
  meter.max=state.category.questions.length;
  meter.value=state.index+1;
  meter.setAttribute("aria-label","Interview questions completed");
  const title=add(sheet,"h3",question.prompt);
  title.tabIndex=-1;
  const textarea=add(sheet,"textarea",undefined,"response-field");
  textarea.rows=6;
  textarea.value=state.answers[state.index];
  textarea.placeholder="Plan or write your answer...";
  textarea.setAttribute("aria-label","Your interview answer");
  textarea.oninput=()=>{state.answers[state.index]=textarea.value;};
  add(sheet,"p","Use a real example and adapt the guidance to your own experience. Your response is not saved.","privacy-note");
  if(state.showGuide) {
    const guide=add(sheet,"div",undefined,"answer-guide");
    add(guide,"h4","Answer framework");
    add(guide,"p",question.guide);
    add(guide,"h4","Example response");
    add(guide,"p",question.example);
  }
  const actions=add(sheet,"div",undefined,"actions");
  button(actions,"Previous",()=>{state.index--;state.showGuide=false;renderInterviewPractice();},undefined,"arrow-left").disabled=state.index===0;
  button(actions,state.showGuide?"Hide answer guide":"Show answer guide",()=>{state.showGuide=!state.showGuide;renderInterviewPractice();});
  if(state.index<state.category.questions.length-1) {
    button(actions,"Next question",()=>{state.index++;state.showGuide=false;renderInterviewPractice();},"primary","arrow-right");
  } else {
    button(actions,"Finish category",()=>{if(leave()) $("catalog").scrollIntoView({behavior:"smooth"});},"primary");
  }
  title.focus();
}
function startInterviewMock() {
  if(!studyAllowed("interview")) return;
  if(!leave()) return;
  const questions=shuffle(interviewCategories.flatMap(category=>
    category.questions.map(question=>({...question,category:category.title}))
  )).slice(0,8);
  interviewMock={questions,answers:Array(questions.length).fill(""),index:0,deadline:Date.now()+15*60*1000,running:true};
  renderInterviewMock();
  interviewClock=setInterval(updateInterviewTimer,250);
}
function updateInterviewTimer() {
  if(!interviewMock?.running) return;
  const seconds=Math.max(0,Math.ceil((interviewMock.deadline-Date.now())/1000));
  if(!seconds) { finishInterviewMock(); return; }
  const timer=$("interviewTimer");
  if(timer) timer.textContent=String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
}
function renderInterviewMock() {
  const state=interviewMock,index=state.index,question=state.questions[index];
  const answered=state.answers.filter(answer=>answer.trim()).length;
  const sheet=startSheet("Mock interview","TIMED MOCK · "+question.category.toUpperCase());
  sheet.lang="en";
  const top=add(sheet,"div",undefined,"section-head");
  add(top,"p",`QUESTION ${index+1} OF ${state.questions.length} · ${answered} ANSWERED`);
  add(top,"strong","15:00","tag").id="interviewTimer";
  const meter=add(sheet,"progress");
  meter.max=state.questions.length;
  meter.value=answered;
  meter.setAttribute("aria-label","Interview questions answered");
  const title=add(sheet,"h3",question.prompt);
  title.tabIndex=-1;
  const textarea=add(sheet,"textarea",undefined,"response-field");
  textarea.rows=6;
  textarea.value=state.answers[index];
  textarea.placeholder="Write brief notes or your answer...";
  textarea.setAttribute("aria-label","Your mock interview answer");
  textarea.oninput=()=>{state.answers[index]=textarea.value;};
  add(sheet,"p","15 minutes for 8 prompts. This is self-review practice, not an automated score; your answers are not saved.","privacy-note");
  const actions=add(sheet,"div",undefined,"actions");
  button(actions,"Previous",()=>{state.index--;renderInterviewMock();},undefined,"arrow-left").disabled=index===0;
  if(index<state.questions.length-1) button(actions,"Next question",()=>{state.index++;renderInterviewMock();},"primary","arrow-right");
  else button(actions,"Review interview",finishInterviewMock,"primary","arrow-right");
  button(actions,"Finish now",()=>{
    const unanswered=state.answers.filter(answer=>!answer.trim()).length;
    if(!unanswered||confirm(`${unanswered} questions have no response. Finish the mock interview?`)) finishInterviewMock();
  });
  updateInterviewTimer();
  title.focus();
}
function finishInterviewMock() {
  const state=interviewMock;
  if(!state?.running) return;
  state.running=false;
  clearInterval(interviewClock);
  const answered=state.answers.filter(answer=>answer.trim()).length;
  const sheet=startSheet("Mock interview review","SELF-REVIEW");
  sheet.lang="en";
  const stats=add(sheet,"div",undefined,"stats");
  [[`${answered}/${state.questions.length}`,"Responses drafted"],[`${state.questions.length-answered}`,"Prompts to retry"]].forEach(([value,label])=>{
    const card=add(stats,"div",undefined,"stat");
    add(card,"strong",value);
    add(card,"span",label);
  });
  add(sheet,"p","There is no automated score. Compare your response with the framework, then make it specific to your own experience.","privacy-note");
  const review=add(sheet,"div",undefined,"mock-review-list");
  state.questions.forEach((question,index)=>{
    const row=add(review,"details",undefined,"review");
    add(row,"summary",`${index+1}. ${question.category}: ${question.prompt}`);
    add(row,"p",`Your response: ${state.answers[index].trim()||"No response entered."}`);
    add(row,"p",`Answer framework: ${question.guide}`);
    add(row,"p",`Example response: ${question.example}`);
  });
  const actions=add(sheet,"div",undefined,"actions");
  button(actions,"Return to categories",()=>{if(leave()) $("catalog").scrollIntoView({behavior:"smooth"});},undefined,"arrow-left");
  button(actions,"Try another mock",()=>{if(leave()) startInterviewMock();},"primary","arrow-right");
  const heading=sheet.querySelector("h2");
  heading.tabIndex=-1;
  heading.focus();
}
function openPreparation(exam) {
  const sheet=startSheet(exam.name,"PREPARATION");
  add(sheet,"p","Choose a topic. Check each answer to see the explanation immediately.");
  const label=add(sheet,"label","Topic","topic-field");
  const select=add(label,"select");
  [["mixed","Mixed subjects"],...exam.topics.map(topic=>[topic,topics[topic]])].forEach(([value,name])=>{
    const option=add(select,"option",name);
    option.value=value;
  });
  const actions=add(sheet,"div",undefined,"actions");
  button(actions,"Start practice",()=>{
    active={exam,pool:select.value==="mixed"?exam.topics:[select.value],used:new Set(),count:0,hits:0};
    nextPractice();
  },"primary hero-cta");
  if(exam.category==="IELTS") button(actions,"Writing & speaking tasks",()=>openIeltsTasks(exam));
  if(exam.category!=="IELTS"&&exam.category!=="IT & Technology") renderRecruitmentUpdates(sheet,exam);
}
function openMockSetup(exam) {
  const sheet=startSheet(exam.name,"TIMED MOCK");
  add(sheet,"p","10 questions · 10 minutes · 1 point per correct answer · no negative marking.");
  add(sheet,"p","This mini mock samples the listed subjects. Use its topic breakdown to plan your revision.");
  if(exam.category==="IELTS") add(sheet,"p","Original short-form practice, not an official IELTS test or band-score estimate. Listening questions use written transcripts; open-answer Writing and Speaking tasks are available from Preparation.","privacy-note");
  button(sheet,"Start timed mock",()=>startMock(exam),"primary hero-cta");
}
function renderRecruitmentUpdates(parent,exam) {
  const section=add(parent,"section",undefined,"recruitment-updates");
  add(section,"p","OFFICIAL NOTICES","eyebrow");
  add(section,"h3","Latest Recruitment Updates");
  const freshness=add(section,"p","Checking the official website…","recruitment-freshness");
  const sourceNote=add(section,"p",undefined,"recruitment-source-note");
  sourceNote.hidden=true;
  const list=add(section,"div",undefined,"recruitment-update-list");
  const footer=add(section,"div",undefined,"recruitment-links");
  const officialLink=site=>{
    if(site?.url) addOfficialLink(footer,`Visit ${site.name} ↗`,site.url);
  };
  const noticeCard=notice=>{
    const card=add(list,"article",undefined,"recruitment-update");
    add(card,"h4",notice.title);
    const facts=[];
    if(notice.publishedAt) facts.push(`Published ${formatRecruitmentDate(notice.publishedAt)}`);
    if(notice.deadline) facts.push(`Last date ${formatRecruitmentDate(notice.deadline)}`);
    if(facts.length) add(card,"p",facts.join(" · "),"recruitment-deadline");
    if(notice.deadline) {
      const closed=notice.deadline<recruitmentToday();
      add(card,"p",closed?"Applications closed":"Applications open",`recruitment-status ${closed?"closed":"open"}`);
    }
    const links=add(card,"div",undefined,"recruitment-links");
    if(notice.noticeUrl) addOfficialLink(links,"View official notice ↗",notice.noticeUrl);
  };
  const showUpdates=data=>{
    const site=data?.officialSite||(data?.source?.site?{name:data.source.name,url:data.source.site}:null);
    if(!data||!data.source) {
      freshness.textContent=site
        ?`Notices for ${exam.name} are published on the ${site.name} website.`
        :`Official notices for ${exam.name} are not tracked yet.`;
      officialLink(site);
      return;
    }
    const checked=data.source.lastUpdated||data.checkedAt;
    freshness.textContent=checked
      ?`Updated from the official ${data.source.name} website · ${formatRecruitmentTime(checked)}`
      :`From the official ${data.source.name} website`;
    const matching=(data.updates||[]).slice(0,5);
    const latest=(data.latest||[]).slice(0,5);
    if(matching.length) {
      matching.forEach(noticeCard);
    } else {
      add(list,"p",latest.length
        ?`No new notice for ${exam.name} right now. Latest from ${data.source.name}:`
        :`No new notice for ${exam.name} right now.`,"recruitment-empty");
      latest.forEach(noticeCard);
    }
    officialLink(site);
  };
  const showError=()=>{
    freshness.textContent="Official notices could not be loaded right now.";
    button(footer,"Try again",()=>{
      recruitmentFeed=null;
      section.remove();
      renderRecruitmentUpdates(parent,exam);
    },"quiet");
  };
  if(window.location.protocol==="file:") {
    freshness.textContent="Open the website online to see the latest official notices.";
    return;
  }
  loadRecruitmentFeed().then(feed=>{
    if(section.isConnected) showUpdates({...(feed.exams?.[exam.name]||{}),checkedAt:feed.generatedAt});
  }).catch(()=>{
    if(section.isConnected) showError();
  });
}
// The notice bot's feed. The Exam Crack server sends it live; on GitHub Pages the bot's workflow
// publishes it to the notice-feed branch every 6 hours, so no commit to main is ever needed.
// The copy inside the site is only a last fallback.
const NOTICE_FEED_URLS=[
  "https://raw.githubusercontent.com/abhishekcoding1/exam-crack/notice-feed/recruitment.json",
  "feed/recruitment.json"
];
let recruitmentFeed=null;
function loadRecruitmentFeed() {
  if(!recruitmentFeed) {
    const urls=location.hostname.endsWith("github.io")?NOTICE_FEED_URLS:["api/recruitment-feed",...NOTICE_FEED_URLS];
    recruitmentFeed=urls.reduce((previous,url)=>previous.catch(()=>fetch(url,{cache:"no-cache"}).then(response=>{
      if(!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    }).then(feed=>{
      if(!feed||!feed.exams) throw new Error("Not a notice feed");
      return feed;
    })),Promise.reject(new Error("start")))
      .catch(error=>{
        recruitmentFeed=null;
        throw error;
      });
  }
  return recruitmentFeed;
}
// Landing page ticker: the newest official notices slide past; each one opens the official notice.
function renderLandingNotices() {
  const strip=$("landingNotices");
  const track=$("landingNoticesTrack");
  if(!strip||!track||location.protocol==="file:") return;
  loadRecruitmentFeed().then(feed=>{
    const notices=(feed.latest||[]).filter(notice=>notice.title&&notice.noticeUrl).slice(0,14);
    if(!notices.length) return;
    const item=(notice,copy)=>{
      const li=document.createElement("li");
      const link=document.createElement("a");
      link.href=notice.noticeUrl;
      link.target="_blank";
      link.rel="noopener noreferrer";
      link.title=notice.title;
      add(link,"b",notice.source||"Official");
      add(link,"span",notice.title.length>96?`${notice.title.slice(0,93).trim()}…`:notice.title);
      const when=notice.deadline&&notice.deadline>=recruitmentToday()
        ?`Last date ${formatRecruitmentDate(notice.deadline)}`
        :notice.publishedAt?formatRecruitmentDate(notice.publishedAt):"";
      if(when) add(link,"small",`${when} ↗`);
      if(copy) {
        li.setAttribute("aria-hidden","true");
        link.tabIndex=-1;
      }
      li.append(link);
      return li;
    };
    // A second, hidden copy makes the loop seamless.
    track.replaceChildren(...notices.map(notice=>item(notice,false)),...notices.map(notice=>item(notice,true)));
    strip.hidden=false;
    requestAnimationFrame(()=>{
      const distance=track.scrollWidth/2;
      track.style.setProperty("--notice-duration",`${Math.max(30,Math.round(distance/55))}s`);
    });
  }).catch(()=>{});
}
function recruitmentToday() {
  return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata"}).format(new Date());
}
function addOfficialLink(parent,label,url) {
  const link=document.createElement("a");
  add(link,"span",label,"button-label");
  link.href=url;
  link.target="_blank";
  link.rel="noopener noreferrer";
  link.className="button";
  parent.append(link);
}
function formatRecruitmentDate(value) {
  const date=new Date(/^\d{4}-\d{2}-\d{2}$/.test(value)?`${value}T00:00:00+05:30`:value);
  return Number.isNaN(date.getTime())?value:new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeZone:"Asia/Kolkata"}).format(date);
}
function formatRecruitmentTime(value) {
  const date=new Date(value);
  return Number.isNaN(date.getTime())?value:new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"}).format(date);
}
function nextPractice() {
  active.question=createQuestion(pick(active.pool),active.used);
  active.selected=null;
  active.checked=false;
  renderPractice();
}
function choices(sheet,q,selected,onPick,reveal=false) {
  const localized=localizedQuestion(q), ui=questionUi[questionLanguage];
  const list=add(sheet,"div",undefined,"choices");
  q.options.forEach((option,i)=>{
    const correct=reveal && option===q.answer;
    const wrong=reveal && option===selected && !correct;
    const style=correct?"correct":wrong?"wrong":option===selected?"selected":"";
    const suffix=correct?" · "+ui.correct:wrong?" · "+ui.your:"";
    const el=button(list,String.fromCharCode(65+i)+". "+localized.options[i]+suffix,()=>onPick(option,i),"choice "+style);
    el.setAttribute("aria-pressed",String(option===selected));
    el.disabled=reveal;
  });
  return list;
}
function renderPractice(focusChoice) {
  const state=active,q=state.question;
  const localized=localizedQuestion(q), ui=questionUi[questionLanguage];
  const sheet=startSheet(state.exam.name,"PREPARATION · "+questionTopic(q.topic).toUpperCase());
  sheet.lang=(q.locales?.[questionLanguage]||questionLanguage==="en")?languageTags[questionLanguage]:"en";
  questionLanguageControl(add(sheet,"div",undefined,"question-toolbar"),()=>renderPractice(),q.topic);
  add(sheet,"p",ui.checked(state.hits,state.count));
  const title=add(sheet,"h3",localized.stem);
  title.tabIndex=-1;
  const list=choices(sheet,q,state.selected,(option,i)=>{
    state.selected=option;
    renderPractice(i);
  },state.checked);
  if(state.checked) add(sheet,"p",(state.selected===q.answer?ui.correctFeedback:ui.reviewFeedback)+" "+localized.why,"feedback");
  const actions=add(sheet,"div",undefined,"actions");
  if(state.checked) button(actions,ui.next,nextPractice,"primary","arrow-right").focus();
  else {
    const check=button(actions,ui.check,()=>{
      state.checked=true;
      state.count++;
      const correct=state.selected===q.answer;
      state.hits+=Number(correct);
      save({type:"practice",exam:state.exam.name,topic:q.topic,correct});
      renderPractice();
    },"primary");
    check.disabled=state.selected===null;
    button(actions,ui.skip,nextPractice);
    (focusChoice===undefined?title:list.children[focusChoice]).focus();
  }
}
function startMock(exam) {
  const used=new Set(), order=shuffle(exam.topics);
  const questions=shuffle(Array.from({length:10},(_,i)=>createQuestion(order[i%order.length],used)));
  active={exam,questions,answers:Array(10).fill(null),index:0,deadline:Date.now()+600000,running:true};
  renderMock();
  clock=setInterval(updateTimer,250);
}
function updateTimer() {
  if(!active?.running) return;
  const seconds=Math.max(0,Math.ceil((active.deadline-Date.now())/1000));
  if(!seconds) { finishMock(); return; }
  $("timer").textContent=String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
}
function renderMock(focusChoice,focusLanguage=false) {
  const state=active, index=state.index, q=state.questions[index];
  const localized=localizedQuestion(q), ui=questionUi[questionLanguage];
  const sheet=startSheet(state.exam.name,"TIMED MOCK · "+questionTopic(q.topic).toUpperCase());
  sheet.lang=(q.locales?.[questionLanguage]||questionLanguage==="en")?languageTags[questionLanguage]:"en";
  const top=add(sheet,"div",undefined,"section-head");
  add(top,"p",`${ui.question} ${index+1} / 10 · ${state.answers.filter(answer=>answer!==null).length} ${ui.answered}`);
  add(top,"strong","10:00","tag").id="timer";
  questionLanguageControl(add(sheet,"div",undefined,"question-toolbar"),()=>renderMock(undefined,true),q.topic);
  const meter=add(sheet,"progress");
  meter.max=10;
  meter.value=state.answers.filter(answer=>answer!==null).length;
  meter.setAttribute("aria-label","Questions answered");
  const title=add(sheet,"h3",localized.stem);
  title.tabIndex=-1;
  const list=choices(sheet,q,state.answers[index],(option,i)=>{
    state.answers[index]=option;
    renderMock(i);
  });
  const actions=add(sheet,"div",undefined,"actions");
  button(actions,ui.previous,()=>{state.index--;renderMock();},undefined,"arrow-left").disabled=index===0;
  button(actions,ui.next,()=>{state.index++;renderMock();},undefined,"arrow-right").disabled=index===9;
  button(actions,ui.submit,()=>{
    const remaining=state.answers.filter(answer=>answer===null).length;
    if(!remaining || confirm(`${remaining} ${ui.unanswered.toLowerCase()}. Submit?`)) finishMock();
  },"primary");
  updateTimer();
  if(active?.running) {
    const target=focusLanguage?sheet.querySelector(".language-control select"):focusChoice===undefined?title:list.children[focusChoice];
    target.focus();
  }
}
function finishMock() {
  const state=active;
  if(!state?.running) return;
  state.running=false;
  clearInterval(clock);
  const counts={};
  let hits=0,answered=0;
  state.questions.forEach((q,i)=>{
    const chosen=state.answers[i],correct=chosen===q.answer;
    hits+=Number(correct);
    answered+=Number(chosen!==null);
    const count=counts[q.topic]??={correct:0,total:0};
    count.correct+=Number(correct);
    count.total++;
  });
  save({
    type:"mock",exam:state.exam.name,hits,total:10,answered,
    topicBreakdown:Object.entries(counts).map(([topic,count])=>({topic,correct:count.correct,total:count.total}))
  });
  const sheet=startSheet(state.exam.name,"MOCK RESULTS");
  const stats=add(sheet,"div",undefined,"stats");
  [[hits+"/10","Score"],[hits*10+"%","Overall score"],[10-answered,"Unanswered"]].forEach(([value,label])=>{
    const card=add(stats,"div",undefined,"stat");
    add(card,"strong",value);
    add(card,"span",label);
  });
  add(sheet,"p","Use this score as a snapshot of your performance on these ten questions.");
  add(sheet,"h3","Topic breakdown");
  const priority=Object.entries(counts).sort((a,b)=>a[1].correct/a[1].total-b[1].correct/b[1].total);
  priority.forEach(([topic,count])=>add(sheet,"p",`${topics[topic]} · ${count.correct}/${count.total}`));
  if(priority[0][1].correct<priority[0][1].total) button(sheet,"Practise lowest-scoring topic",()=>{
    mode="practice";
    updateModeContent();
    active={exam:state.exam,pool:[priority[0][0]],used:new Set(),count:0,hits:0};
    nextPractice();
  },"primary");
  const reviewHeading=add(sheet,"h3",questionUi[questionLanguage].review,"mock-review-title");
  const reviewList=add(sheet,"div",undefined,"mock-review-list");
  function renderReview() {
    const ui=questionUi[questionLanguage];
    reviewHeading.textContent=ui.review;
    reviewList.replaceChildren();
    state.questions.forEach((q,i)=>{
      const localized=localizedQuestion(q);
      const chosen=state.answers[i];
      const selectedLabel=chosen===null?ui.unanswered:localized.options[q.options.indexOf(chosen)];
      const correctLabel=localized.options[q.options.indexOf(q.answer)];
      const row=add(reviewList,"details",undefined,"review");
      add(row,"summary",`${i+1}. ${localized.stem}`);
      add(row,"p",`${ui.your} · ${selectedLabel}`);
      add(row,"p",`${ui.correct} · ${correctLabel}`);
      add(row,"p",localized.why);
    });
  }
  if(state.questions.some(question=>Object.keys(question.locales||{}).some(code=>code!=="en"))) {
    questionLanguageControl(add(sheet,"div",undefined,"question-toolbar"),renderReview);
  } else add(sheet,"p","Mock question content is provided in English.","language-unavailable");
  renderReview();
  const title=sheet.querySelector("h2");
  title.tabIndex=-1;
  title.focus();
}
function progressPercent(correct,total) {
  return total?Math.round(correct/total*100):0;
}
function buildProgressSnapshot() {
  const practice=practiceStats();
  const history=mocks().slice().reverse();
  const topicSummary=Object.create(null), examSummary=Object.create(null);
  const ensureTopic=topic=>topicSummary[topic]??={correct:0,total:0};
  const ensureExam=name=>examSummary[name]??={name,practiceAnswers:0,practiceCorrect:0,mocks:0,mockHits:0,mockPossible:0,bestMock:0};
  practice.forEach(row=>{
    const topic=ensureTopic(row.topic||"unknown");
    topic.total++;
    topic.correct+=Number(Boolean(row.correct));
    const exam=ensureExam(row.exam||"Unknown exam");
    exam.practiceAnswers++;
    exam.practiceCorrect+=Number(Boolean(row.correct));
  });
  history.forEach(row=>{
    const exam=ensureExam(row.exam||"Unknown exam");
    const hits=Number(row.hits)||0;
    const total=Number(row.total)||10;
    exam.mocks++;
    exam.mockHits+=hits;
    exam.mockPossible+=total;
    exam.bestMock=Math.max(exam.bestMock,progressPercent(hits,total));
    const breakdown=Array.isArray(row.topicBreakdown)
      ?row.topicBreakdown
      :row.topicBreakdown&&typeof row.topicBreakdown==="object"
        ?Object.entries(row.topicBreakdown).map(([topic,result])=>({topic,...result}))
        :[];
    breakdown.forEach(result=>{
      if(!result.topic) return;
      const topic=ensureTopic(result.topic);
      topic.total+=Number(result.total)||0;
      topic.correct+=Number(result.correct)||0;
    });
  });
  const topicRows=Object.entries(topicSummary).map(([topic,result])=>({
    topic,attempts:result.total,correct:result.correct,accuracy:progressPercent(result.correct,result.total)
  })).sort((a,b)=>a.accuracy-b.accuracy||b.attempts-a.attempts);
  const focusTopics=topicRows.filter(row=>row.attempts>=3&&row.accuracy<60).slice(0,3);
  const strongTopics=topicRows.filter(row=>row.attempts>=3&&row.accuracy>=80).sort((a,b)=>b.accuracy-a.accuracy||b.attempts-a.attempts).slice(0,3);
  const examRows=Object.values(examSummary).map(exam=>({
    ...exam,
    practiceAccuracy:progressPercent(exam.practiceCorrect,exam.practiceAnswers),
    mockAverage:exam.mockPossible?progressPercent(exam.mockHits,exam.mockPossible):0
  })).sort((a,b)=>(b.practiceAnswers+b.mocks*10)-(a.practiceAnswers+a.mocks*10));
  const mockPercentages=history.map(row=>progressPercent(Number(row.hits)||0,Number(row.total)||10));
  const practiceCorrect=practice.filter(row=>row.correct).length;
  return {
    generatedAt:new Date(),
    practiceCount:practice.length,
    practiceCorrect,
    practiceAccuracy:progressPercent(practiceCorrect,practice.length),
    mockCount:history.length,
    mockAverage:mockPercentages.length?Math.round(mockPercentages.reduce((sum,value)=>sum+value,0)/mockPercentages.length):0,
    mockBest:mockPercentages.length?Math.max(...mockPercentages):0,
    topicRows,focusTopics,strongTopics,examRows,recentMocks:history.slice(0,12),
    hasActivity:practice.length>0||history.length>0
  };
}
function formatProgressDate(value) {
  const date=value instanceof Date?value:new Date(value);
  return Number.isNaN(date.getTime())?"Date not recorded":new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeZone:"Asia/Kolkata"}).format(date);
}
function appendProgressTable(parent,headers,rows,emptyMessage) {
  const wrapper=add(parent,"div",undefined,"progress-table-wrap");
  const table=add(wrapper,"table",undefined,"progress-table");
  const head=add(table,"thead");
  const headingRow=add(head,"tr");
  headers.forEach(header=>add(headingRow,"th",header));
  const body=add(table,"tbody");
  if(!rows.length) {
    const row=add(body,"tr");
    const cell=add(row,"td",emptyMessage);
    cell.colSpan=headers.length;
    return table;
  }
  rows.forEach(values=>{
    const row=add(body,"tr");
    values.forEach(value=>add(row,"td",String(value)));
  });
  return table;
}
function escapeMarkup(value) {
  return String(value??"").replace(/[&<>"']/g,character=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[character]);
}
// Exam Crack mark, copied from assets/brand/logo.svg (120-unit artwork) so certificates stay self-contained.
const brandMarkArtwork="<path d=\"M20 82C22 112 72 112 88 72C95 55 99 41 102 28\" fill=\"none\" stroke=\"#0d1117\" stroke-width=\"16\" stroke-linecap=\"round\"/><g transform=\"rotate(-7 62 70)\"><rect x=\"34\" y=\"34\" width=\"58\" height=\"72\" rx=\"8\" fill=\"#eef2f6\" stroke=\"#0d1117\" stroke-width=\"4\"/><rect x=\"42\" y=\"50\" width=\"15\" height=\"15\" rx=\"3.5\" fill=\"#1d2430\"/><path d=\"M45.5 57.5l3.5 3.5 5.5-7\" fill=\"none\" stroke=\"#d7fa79\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect x=\"62\" y=\"51.5\" width=\"22\" height=\"5\" rx=\"2.5\" fill=\"#9aa6b5\"/><rect x=\"62\" y=\"59\" width=\"15\" height=\"4\" rx=\"2\" fill=\"#c3ccd6\"/><rect x=\"42\" y=\"72\" width=\"15\" height=\"15\" rx=\"3.5\" fill=\"#1d2430\"/><path d=\"M45.5 79.5l3.5 3.5 5.5-7\" fill=\"none\" stroke=\"#d7fa79\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect x=\"62\" y=\"73.5\" width=\"22\" height=\"5\" rx=\"2.5\" fill=\"#9aa6b5\"/><rect x=\"62\" y=\"81\" width=\"15\" height=\"4\" rx=\"2\" fill=\"#c3ccd6\"/><rect x=\"42\" y=\"95\" width=\"38\" height=\"4\" rx=\"2\" fill=\"#c3ccd6\"/></g><path d=\"M20 82C22 112 72 112 88 72C95 55 99 41 102 28\" fill=\"none\" stroke=\"#d7fa79\" stroke-width=\"8\" stroke-linecap=\"round\"/><path d=\"M90 30L109 12L111 38Z\" fill=\"#d7fa79\" stroke=\"#0d1117\" stroke-width=\"4\" stroke-linejoin=\"round\"/><path d=\"M28 33v13c0 9 42 9 42 0V33L49 42Z\" fill=\"#1d2430\" stroke=\"#0d1117\" stroke-width=\"4\" stroke-linejoin=\"round\"/><path d=\"M8 28L49 11L90 28L49 45Z\" fill=\"#2c3547\" stroke=\"#0d1117\" stroke-width=\"4\" stroke-linejoin=\"round\"/><path d=\"M20 27L49 15L62 20.5\" fill=\"none\" stroke=\"#3d4860\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M49 28L22 34V52\" fill=\"none\" stroke=\"#d7fa79\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"49\" cy=\"28\" r=\"4\" fill=\"#d7fa79\" stroke=\"#0d1117\" stroke-width=\"2\"/><path d=\"M17 51h10l2.5 13h-15Z\" fill=\"#d7fa79\" stroke=\"#0d1117\" stroke-width=\"2.5\" stroke-linejoin=\"round\"/>";
function svgBrandMark(x,y,size) {
  const scale=(size/120).toFixed(3);
  return `<g transform="translate(${x} ${y}) scale(${scale})">${brandMarkArtwork}</g>`;
}
// The original Exam Crack wordmark, embedded as a data URL so the downloaded certificate stays one self-contained file.
const ORIGINAL_LOGO_SRC="assets/brand/logo-full.png?v=4";
let certificateLogoDataUrl=null, certificateLogoRequest=null;
function loadCertificateLogo() {
  if(!certificateLogoRequest) {
    certificateLogoRequest=fetch(ORIGINAL_LOGO_SRC)
      .then(response=>response.ok?response.blob():Promise.reject(new Error("logo unavailable")))
      .then(blob=>new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);
        reader.onerror=()=>reject(reader.error);
        reader.readAsDataURL(blob);
      }))
      .then(url=>{ certificateLogoDataUrl=url; return url; })
      .catch(()=>null);
  }
  return certificateLogoRequest;
}
function certificateBrand() {
  // Opened straight from disk the logo cannot be fetched, so the drawn mark and name are used instead.
  if(!certificateLogoDataUrl) return `${svgBrandMark(536,62,48)}
  <text x="560" y="124" text-anchor="middle" fill="#13212c" font-family="Arial,sans-serif" font-size="13" font-weight="700" letter-spacing="4">EXAM CRACK</text>`;
  return `<image href="${certificateLogoDataUrl}" x="472" y="60" width="176" height="59" preserveAspectRatio="xMidYMid meet"/>`;
}
// Certificate ornaments: a guilloche rosette watermark, corner flourishes and the Exam Crack seal.
const CERT_NAVY="#13212c", CERT_GOLD="#b08d3e", CERT_GOLD_LIGHT="#e8d7a3";
// "Exam Crack" set in Great Vibes (Google Fonts, SIL Open Font License 1.1) and converted to outlines,
// so the signature looks the same on every device without loading a font.
const CERT_SIGNATURE_PATH="M160.4 631.0L160.4 631.0Q155.2 631.0 151.8 629.5Q148.4 628.0 146.8 625.7Q145.2 623.4 145.2 620.7L145.2 620.7Q145.2 617.7 146.7 615.3Q148.3 612.8 150.8 611Q153.3 609.2 156.4 608.1Q159.4 607.1 162.4 607.0L162.4 607.0Q159.8 606 158.1 604.3Q156.5 602.6 156.5 600.6L156.5 600.6Q156.5 598.6 157.8 596.7Q159.1 594.9 161.2 593.3Q163.4 591.7 166.1 590.5Q168.8 589.4 171.8 588.8Q174.7 588.1 177.5 588.1L177.5 588.1Q181.9 588.1 184.6 589.6Q187.2 591.1 187.2 593.5L187.2 593.5Q187.2 595.6 184.9 597.8Q182.6 599.9 178.5 600.8L178.5 600.8Q177.7 600.9 177.4 600.9L177.4 600.9Q176.9 600.9 176.9 600.5L176.9 600.5Q176.9 600.3 177.0 600.2Q177.2 600.1 177.8 600.0L177.8 600.0Q180.8 599.0 182.5 597.1Q184.3 595.3 184.3 593.3L184.3 593.3Q184.3 591.5 182.6 590.4Q180.9 589.4 177.6 589.4L177.6 589.4Q174.6 589.4 171.5 590.2Q168.5 591.0 165.9 592.6Q163.4 594.1 161.8 596.1Q160.3 598.1 160.3 600.5L160.3 600.5Q160.3 602.2 161.3 603.3Q162.3 604.3 163.8 604.9Q165.4 605.5 167.0 605.9Q168.7 606.3 170.1 606.8L170.1 606.8Q170.6 606.9 170.8 607.1Q170.9 607.4 170.9 607.6L170.9 607.6Q170.9 608.3 170.2 608.8Q169.5 609.2 168.2 609.2L168.2 609.2Q167.4 609.2 166.4 609.2Q165.4 609.1 164.3 609.1L164.3 609.1Q162.8 609.1 161.0 609.3Q159.3 609.5 157.3 610.1L157.3 610.1Q154.7 610.9 152.7 612.6Q150.8 614.3 149.8 616.4Q148.7 618.4 148.7 620.4L148.7 620.4Q148.7 623 149.9 625.1Q151.1 627.2 153.7 628.4Q156.3 629.6 160.6 629.6L160.6 629.6Q164.5 629.6 168.1 628.6Q171.8 627.6 174.9 626.1Q178.0 624.5 180.2 622.8L180.2 622.8Q182.0 621.4 183.1 619.9Q184.2 618.4 184.2 617.3L184.2 617.3Q184.2 615.9 182.3 615.5L182.3 615.5Q181.8 615.5 181.8 615.3L181.8 615.3Q181.8 614.9 182.5 614.9L182.5 614.9Q183.9 614.9 185.0 615.8Q186.2 616.8 186.2 618.3L186.2 618.3Q186.2 621.1 182.1 624.3L182.1 624.3Q179.7 626.2 176.1 627.7Q172.6 629.2 168.5 630.1Q164.5 631.0 160.4 631.0ZM185.6 629.7L185.6 629.7Q184.9 629.7 184.8 629.3Q184.7 629.0 184.7 628.7L184.7 628.7Q186.2 628.7 187.6 627.6Q188.9 626.6 190.1 624.9Q191.3 623.2 192.2 621.2Q193.1 619.3 193.6 617.4Q194.1 615.5 194.1 614.3L194.1 614.3Q194.1 612.5 193 612.5L193 612.5Q192.3 612.5 191.6 613.3Q190.8 614.1 190.1 615.5L190.1 615.5Q189.5 616.5 189.1 617.6Q188.6 618.6 188.6 618.8L188.6 618.8L188.6 618.8Q188.6 618.8 188.6 618.8Q188.6 618.8 188.6 618.8L188.6 618.8Q188.3 618.8 188.1 618.8Q187.9 618.7 187.9 618.4L187.9 618.4Q188.3 617.6 188.7 616.6Q189.2 615.5 189.7 614.6L189.7 614.6Q190.3 613.2 191.3 612.2Q192.3 611.2 193.8 611.2L193.8 611.2Q195.6 611.2 196.1 612.3Q196.7 613.3 196.7 614.8L196.7 614.8Q196.7 616.1 196.4 617.5L196.4 617.5Q197.3 615.8 198.5 614.0Q199.7 612.3 200.8 611.3L200.8 611.3Q201.3 610.8 201.8 610.5Q202.3 610.1 202.9 610.1L202.9 610.1Q203.6 610.1 204.0 610.5Q204.4 610.8 204.4 611.4L204.4 611.4Q204.4 612.1 203.8 612.7Q203.1 613.3 202.3 613.3L202.3 613.3Q201.3 613.3 201.1 612.4L201.1 612.4Q200.1 613.4 199.1 614.9Q198 616.4 197.1 618.0Q196.2 619.7 195.7 621.3L195.7 621.3Q195.5 622.3 195.5 623.1L195.5 623.1Q195.5 624.5 195.9 625.6Q196.3 626.9 197.6 626.9L197.6 626.9Q199.7 626.9 201.3 624.5Q202.9 622.3 204.7 618.4L204.7 618.4Q205.3 618.4 205.3 618.8L205.3 618.8Q204.7 620.1 203.9 621.7Q203.2 623.3 202.2 624.8Q201.2 626.2 199.9 627.1Q198.6 628 196.9 628L196.9 628Q195.6 628 194.7 627.3Q193.8 626.5 193.3 625.5Q192.8 624.4 192.8 623.4L192.8 623.4L192.8 622.1Q191.7 624.5 190.2 626.5Q188.7 628.5 187.2 629.2L187.2 629.2Q186.8 629.4 186.4 629.5Q186.1 629.7 185.6 629.7ZM215.5 628.1L215.5 628.1Q214.3 628.1 213.5 627.5Q212.6 626.9 212.6 624.9L212.6 624.9Q212.6 624 212.7 623.3Q212.8 622.5 213.0 621.6L213.0 621.6Q212.6 622.4 211.8 623.5Q211 624.6 210.0 625.6Q209.0 626.7 208.0 627.4Q207 628.1 206.1 628.1L206.1 628.1Q204.8 628.1 204 626.9Q203.2 625.8 203.2 623.9L203.2 623.9Q203.2 621.8 204.1 619.5Q205.1 617.1 206.8 615.0Q208.4 612.8 210.5 611.5Q212.7 610.1 215.0 610.1L215.0 610.1Q216.2 610.1 217.3 610.5Q218.3 610.9 219.1 611.7L219.1 611.7Q219.4 612.0 219.4 612.5L219.4 612.5Q219.4 612.8 219.2 613Q218.9 613.2 218.5 613.1L218.5 613.1Q218 611.4 216.2 611.4L216.2 611.4Q215.3 611.4 214.3 611.9L214.3 611.9Q212.9 612.6 211.4 614.1Q209.8 615.6 208.5 617.6Q207.2 619.5 206.3 621.5Q205.5 623.4 205.5 625L205.5 625Q205.5 626.6 206.8 626.6L206.8 626.6Q207.8 626.6 209.0 625.6Q210.2 624.5 211.3 623.0Q212.3 621.4 213.3 619.9Q214.1 618.3 214.6 617.4L214.6 617.4Q215.4 616 216.0 615.1Q216.7 614.2 217.9 614.2L217.9 614.2Q218.4 614.2 219 614.4Q219.5 614.5 220.1 614.4L220.1 614.4Q218.6 615.9 217.5 618.0Q216.4 620 215.8 622.0Q215.2 624.0 215.2 625.3L215.2 625.3Q215.2 626.8 216.2 626.8L216.2 626.8Q217 626.8 217.9 625.9Q218.8 625 219.7 623.6Q220.6 622.3 221.3 620.8Q222.1 619.4 222.5 618.4L222.5 618.4Q222.8 618.4 223.0 618.4Q223.1 618.5 223.1 618.8L223.1 618.8Q223.1 619 223.0 619.2Q222.8 619.5 222.6 620L222.6 620Q222.2 620.8 221.5 622.1Q220.8 623.5 219.8 624.9Q218.9 626.3 217.8 627.2Q216.7 628.1 215.5 628.1ZM217.7 628.3L217.7 628.3Q219.5 624.7 221.2 621.1Q222.8 617.5 224.5 614.4L224.5 614.4Q225.5 612.5 226.2 611.8Q226.9 611.1 228.0 611.1L228.0 611.1Q228.4 611.1 228.9 611.2Q229.3 611.4 229.8 611.4L229.8 611.4Q230.1 611.4 230.3 611.3L230.3 611.3Q229.5 611.7 228.4 613.3Q227.3 614.9 226.2 616.9Q225.0 619.0 224.2 620.8L224.2 620.8Q225.1 619.6 226.1 618.5Q227.2 617.3 228.4 616.3L228.4 616.3Q229.5 615.3 230.7 614.2Q231.9 613.0 233.2 612.3Q234.3 611.5 235.3 611.5L235.3 611.5Q235.6 611.5 235.7 611.5L235.7 611.5Q236.7 611.9 236.7 612.8L236.7 612.8Q236.7 613.1 236.4 613.7L236.4 613.7Q235.8 615.4 234.7 617.2Q233.7 619.0 232.8 620.8L232.8 620.8Q233.5 619.9 234.7 618.5Q235.8 617.3 236.9 616.3L236.9 616.3Q238.0 615.3 239.8 614.1Q241.4 613.0 243.1 612.3Q244.8 611.5 245.8 611.5L245.8 611.5Q246.1 611.5 246.3 611.5L246.3 611.5Q246.3 611.5 245.7 612.5Q245.2 613.5 244.3 615.0Q243.5 616.6 242.7 618.4Q241.8 620.1 241.1 621.8Q240.4 623.4 240.3 624.5L240.3 624.5Q240.1 625.1 240.1 625.7L240.1 625.7Q240.1 626.5 240.4 626.8Q240.7 627 241.1 627L241.1 627Q242.1 627 243.0 626.1Q244 625.3 244.9 624.0Q245.9 622.6 246.7 621.1Q247.4 619.6 248 618.4L248 618.4Q248.6 618.4 248.6 618.8L248.6 618.8Q248.1 620.1 247.2 621.8Q246.4 623.4 245.3 624.9Q244.3 626.3 243.1 627.3Q241.8 628.2 240.3 628.2L240.3 628.2Q239.3 628.2 238.4 627.5Q237.4 626.8 237.4 624.9L237.4 624.9Q237.4 622.9 238.4 620.8Q239.4 618.8 240.4 617.0L240.4 617.0Q240.9 616.2 240.9 615.7L240.9 615.7Q240.9 615.1 240.3 615.1L240.3 615.1Q239.8 615.1 239.0 615.6Q238.1 616.1 236.8 617.4L236.8 617.4Q236 618.1 234.9 619.4Q233.8 620.8 232.8 622.3Q231.7 623.9 230.8 625.4Q230.0 626.9 229.8 628L229.8 628Q229.0 628 228.6 627.4Q228.2 626.8 228.2 625.9L228.2 625.9Q228.2 625.8 228.2 625.6Q228.2 625.5 228.2 625.3L228.2 625.3Q228.4 623.7 229 622.6Q229.5 621.5 230.3 620.1L230.3 620.1Q230.6 619.5 231.0 618.6Q231.5 617.7 231.8 616.9Q232.2 616.0 232.2 615.5L232.2 615.5Q232.2 615 231.8 615L231.8 615Q231.3 615 230.6 615.5Q229.9 615.9 229.3 616.5Q228.6 617.0 228.3 617.4L228.3 617.4Q227 618.5 225.2 620.8Q223.4 623.0 221.3 627.2L221.3 627.2Q221.0 627.8 220.7 627.9Q220.3 628 219.4 628L219.4 628Q218.8 628 218.5 628.0Q218.1 628.0 217.7 628.3ZM272.2 633.4L272.2 633.4Q267.6 633.4 264.1 631.5Q260.6 629.7 258.6 626.1Q256.6 622.5 256.6 617.4L256.6 617.4Q256.6 614.3 257.4 611.1Q258.2 608.0 259.6 605.2Q261.0 602.4 262.7 600.0L262.7 600.0Q261.9 597.0 261.9 593.5L261.9 593.5Q261.9 590.8 262.5 588.4L262.5 588.4Q262.7 587.7 263.2 587.7L263.2 587.7Q263.6 587.7 263.6 588.2L263.6 588.2Q263.4 589.2 263.3 590.3Q263.2 591.5 263.2 593L263.2 593Q263.2 595.9 263.8 598.5L263.8 598.5Q264.3 597.9 264.8 597.3L264.8 597.3Q266.8 595.0 269.6 593.1Q272.4 591.1 275.8 589.9Q279.3 588.7 283.1 588.7L283.1 588.7Q286.7 588.7 289.7 590.0Q292.7 591.4 294.5 593.8Q296.4 596.3 296.4 599.8L296.4 599.8Q296.4 602 295.2 604.3Q294 606.6 291.8 608.5Q289.7 610.5 286.6 611.6Q283.5 612.9 279.7 612.9L279.7 612.9Q274.7 612.9 270.6 610.6Q266.4 608.5 264.1 604.0L264.1 604.0Q262.1 607.5 261.2 611.1Q260.2 614.8 260.2 618.1L260.2 618.1Q260.2 622.9 261.8 625.9Q263.4 628.9 266.2 630.3Q269.1 631.8 272.7 631.8L272.7 631.8Q279.2 631.8 284.1 628.5Q289.1 625.2 292.3 618.4L292.3 618.4Q292.9 618.4 292.9 618.8L292.9 618.8Q289.8 626.2 284.4 629.8Q279 633.4 272.2 633.4ZM266.3 600.6L266.3 600.6Q265.6 601.5 265 602.5L265 602.5Q266.8 606.5 270.4 609.0Q274.0 611.5 279.4 611.5L279.4 611.5Q282.9 611.5 285.6 610.5Q288.3 609.5 290.2 607.7Q292.1 606.0 293.1 603.8Q294.1 601.7 294.1 599.5L294.1 599.5Q294.1 596.9 292.6 594.9Q291.2 592.9 288.8 591.8Q286.3 590.6 283.2 590.6L283.2 590.6Q280.1 590.6 277.0 592.0Q273.9 593.3 271.1 595.5Q268.3 597.8 266.3 600.6ZM292.3 618.2L292.3 618.2Q292.7 617.4 293.4 615.5Q294 613.6 294.7 611.3Q295.4 609 295.8 607.0L295.8 607.0Q295.9 606.1 296.3 605.8Q296.7 605.4 297.2 605.4L297.2 605.4Q297.8 605.4 298.4 606.0Q298.9 606.6 298.9 607.8L298.9 607.8Q298.9 609.2 298.1 610.2Q297.3 611.2 296.1 612.1L296.1 612.1Q296.6 612.1 297.1 612.2Q297.7 612.2 298.3 612.2L298.3 612.2Q300.7 612.2 302.9 611.9L302.9 611.9Q303.1 612.2 303.1 612.4L303.1 612.4Q303.1 613 302.7 614Q302.3 615 301.9 615.8L301.9 615.8Q301.7 616.3 301.1 617.4Q300.5 618.6 299.8 620.1Q299.1 621.5 298.6 623.0Q298.2 624.4 298.2 625.4L298.2 625.4Q298.2 626.7 299.2 626.7L299.2 626.7Q300.1 626.7 301.8 624.5Q303.5 622.3 305.2 618.4L305.2 618.4Q305.8 618.4 305.8 618.8L305.8 618.8Q305.3 620.1 304.4 621.8Q303.6 623.4 302.6 624.8Q301.6 626.2 300.4 627.1Q299.3 628.0 298.1 628.0L298.1 628.0Q297.1 628.0 296.2 627.3Q295.2 626.5 295.2 624.8L295.2 624.8Q295.2 623.2 295.8 621.7Q296.4 620.3 297.2 619.0Q297.9 617.6 298.5 616.6Q299.1 615.6 299.1 615.0L299.1 615.0Q299.1 614.1 298.0 613.8Q296.9 613.4 295.1 613.3L295.1 613.3Q294.2 615.6 293.7 616.7Q293.3 617.8 292.9 618.8L292.9 618.8Q292.1 618.8 292.3 618.2ZM316.1 628.1L316.1 628.1Q314.9 628.1 314.0 627.5Q313.1 626.9 313.1 624.9L313.1 624.9Q313.1 624 313.3 623.3Q313.4 622.5 313.6 621.6L313.6 621.6Q313.1 622.4 312.4 623.5Q311.6 624.6 310.6 625.6Q309.6 626.7 308.6 627.4Q307.6 628.1 306.6 628.1L306.6 628.1Q305.4 628.1 304.6 626.9Q303.8 625.8 303.8 623.9L303.8 623.9Q303.8 621.8 304.7 619.5Q305.6 617.1 307.3 615.0Q308.9 612.8 311.1 611.5Q313.3 610.1 315.6 610.1L315.6 610.1Q316.8 610.1 317.8 610.5Q318.9 610.9 319.6 611.7L319.6 611.7Q320 612.0 320 612.5L320 612.5Q320 612.8 319.8 613Q319.5 613.2 319.1 613.1L319.1 613.1Q318.6 611.4 316.8 611.4L316.8 611.4Q315.9 611.4 314.8 611.9L314.8 611.9Q313.4 612.6 311.9 614.1Q310.4 615.6 309.1 617.6Q307.8 619.5 306.9 621.5Q306.1 623.4 306.1 625L306.1 625Q306.1 626.6 307.3 626.6L307.3 626.6Q308.4 626.6 309.6 625.6Q310.8 624.5 311.8 623.0Q312.9 621.4 313.8 619.9Q314.7 618.3 315.2 617.4L315.2 617.4Q315.9 616 316.6 615.1Q317.3 614.2 318.4 614.2L318.4 614.2Q319 614.2 319.6 614.4Q320.1 614.5 320.7 614.4L320.7 614.4Q319.2 615.9 318.1 618.0Q316.9 620 316.4 622.0Q315.8 624.0 315.8 625.3L315.8 625.3Q315.8 626.8 316.8 626.8L316.8 626.8Q317.6 626.8 318.5 625.9Q319.4 625 320.3 623.6Q321.1 622.3 321.9 620.8Q322.6 619.4 323.1 618.4L323.1 618.4Q323.4 618.4 323.5 618.4Q323.7 618.5 323.7 618.8L323.7 618.8Q323.6 619 323.5 619.2Q323.4 619.5 323.1 620L323.1 620Q322.8 620.8 322.1 622.1Q321.4 623.5 320.4 624.9Q319.4 626.3 318.4 627.2Q317.3 628.1 316.1 628.1ZM327.4 628.2L327.4 628.2Q324.6 628.2 323.3 626.8Q322 625.3 322 622.9L322 622.9Q322 621.7 322.4 620.2Q322.9 618.7 323.6 617.1Q324.4 615.6 325.3 614.4L325.3 614.4Q326.8 612.5 328.5 611.4Q330.3 610.3 332.0 610.3L332.0 610.3Q333.9 610.3 334.8 611.1Q335.6 612.0 335.6 613.0L335.6 613.0Q335.6 614.1 335.1 614.9Q334.6 615.8 334.0 616.3Q333.3 616.8 332.9 616.8L332.9 616.8Q332.5 616.8 332.2 616.5L332.2 616.5Q332.6 616.0 333.0 615.3Q333.5 614.5 333.7 613.9L333.7 613.9Q333.9 613.3 333.9 612.7L333.9 612.7Q333.9 611.4 332.7 611.4L332.7 611.4Q331.3 611.4 329.9 612.6Q328.5 613.8 327.4 615.7Q326.3 617.5 325.6 619.6Q324.9 621.7 324.9 623.5L324.9 623.5Q324.9 625.0 325.6 626.1Q326.3 627.1 327.8 627.1L327.8 627.1Q329.8 627.1 331.4 625.8Q332.9 624.5 334.1 622.5Q335.3 620.5 336.3 618.4L336.3 618.4Q336.4 618.4 336.6 618.4Q336.8 618.5 336.8 618.8L336.8 618.8Q335.8 621.3 334.5 623.5Q333.1 625.6 331.4 626.9Q329.7 628.2 327.4 628.2ZM344.9 628.4L344.9 628.4Q343.5 628.2 342.6 627.3Q341.7 626.4 341.3 625.1Q340.9 623.9 340.9 622.8L340.9 622.8Q340.9 620.8 341.8 619.6Q342.7 618.4 343.5 618.3L343.5 618.3Q344.3 618.4 345.4 617.9Q346.6 617.5 347.4 616.8L347.4 616.8Q348.9 615.6 348.9 614.4L348.9 614.4Q348.9 613.1 347.4 613.1L347.4 613.1Q346.6 613.1 345.4 613.7Q344.2 614.3 342.6 615.6L342.6 615.6Q340.6 617.3 338.4 620.1L338.4 620.1Q338.1 620.8 337.7 622.1Q337.3 623.4 337.1 624.7Q336.8 626.0 336.8 627L336.8 627Q336.8 627.8 337.0 628L337.0 628L333.9 628Q333.3 628 333.3 627.5L333.3 627.5Q333.3 627.4 333.4 627.3Q333.4 627.2 333.5 626.9L333.5 626.9Q334.2 624.3 335.2 622.3Q336.1 620.3 336.8 618.8L336.8 618.8Q336.3 619.0 336.3 618.7Q336.2 618.5 336.2 618.4L336.2 618.4Q336.6 617.5 337.4 615.8Q338.2 614 339.4 611.7Q340.5 609.4 341.8 606.8Q343.1 604.3 344.4 601.9L344.4 601.9Q345.7 599.5 346.5 598.5Q347.3 597.5 348.5 597.5L348.5 597.5Q349.0 597.5 349.6 597.6Q350.2 597.8 350.7 597.7L350.7 597.7Q349.6 598.6 348.0 601.2Q346.3 603.7 344.5 607.0Q342.6 610.4 340.9 613.9L340.9 613.9Q340.4 614.9 340.0 616Q339.5 617.1 339.1 618.2L339.1 618.2Q340.2 616.9 341.5 615.5Q342.9 614.1 344.4 612.9Q345.8 611.8 347.3 611.2L347.3 611.2Q348.9 610.6 350.0 610.6L350.0 610.6Q351.2 610.6 351.7 611.1Q352.2 611.7 352.2 612.5L352.2 612.5Q352.2 613.5 351.5 614.8Q350.7 616.1 349.4 617.1L349.4 617.1Q348.3 617.9 347.1 618.4Q345.9 619.0 344.3 619.1L344.3 619.1Q344.0 619.8 343.9 620.5Q343.7 621.3 343.7 622.0L343.7 622.0Q343.7 623.9 344.6 625.4Q345.5 626.9 347.0 626.9L347.0 626.9Q347.7 626.9 348.5 626.5Q349.3 626.0 350.2 625.1L350.2 625.1Q351.2 624.1 352.2 622.3Q353.2 620.5 354.2 618.4L354.2 618.4Q354.8 618.4 354.8 618.8L354.8 618.8Q353.0 623.1 351.3 625.3Q349.6 627.4 348.1 627.9Q346.5 628.5 344.9 628.4Z";
function certificateRosette(cx,cy) {
  let lines="";
  for(let i=0;i<36;i++) lines+=`<ellipse cx="${cx}" cy="${cy}" rx="230" ry="86" transform="rotate(${i*5} ${cx} ${cy})"/>`;
  for(let i=0;i<24;i++) lines+=`<ellipse cx="${cx}" cy="${cy}" rx="120" ry="44" transform="rotate(${i*7.5} ${cx} ${cy})"/>`;
  return `<g fill="none" stroke="#c9b06a" stroke-width=".6" opacity=".16">${lines}</g>`;
}
function certificateCorners() {
  const corner=`<path d="M0 54V12Q0 0 12 0H54" fill="none" stroke="${CERT_GOLD}" stroke-width="2"/><path d="M10 40V18Q10 10 18 10H40" fill="none" stroke="${CERT_GOLD}" stroke-width="1"/><rect x="15" y="15" width="9" height="9" transform="rotate(45 19.5 19.5)" fill="${CERT_GOLD}"/><circle cx="60" cy="0" r="2" fill="${CERT_GOLD}"/><circle cx="0" cy="60" r="2" fill="${CERT_GOLD}"/>`;
  return [[58,58,1,1],[1062,58,-1,1],[58,734,1,-1],[1062,734,-1,-1]]
    .map(([x,y,sx,sy])=>`<g transform="translate(${x} ${y}) scale(${sx} ${sy})">${corner}</g>`).join("");
}
function certificateSeal(cx,cy,year) {
  const points=[];
  for(let i=0;i<48;i++) {
    const angle=i/48*Math.PI*2, radius=i%2?54:60;
    points.push(`${(cx+Math.cos(angle)*radius).toFixed(1)},${(cy+Math.sin(angle)*radius).toFixed(1)}`);
  }
  return `<g>
    <path d="M${cx-20} ${cy+40}L${cx-34} ${cy+96}L${cx-21} ${cy+86}L${cx-9} ${cy+100}L${cx-2} ${cy+46}Z" fill="#7da22b"/>
    <path d="M${cx+20} ${cy+40}L${cx+34} ${cy+96}L${cx+21} ${cy+86}L${cx+9} ${cy+100}L${cx+2} ${cy+46}Z" fill="${CERT_NAVY}"/>
    <polygon points="${points.join(" ")}" fill="${CERT_GOLD}"/>
    <circle cx="${cx}" cy="${cy}" r="50" fill="${CERT_NAVY}"/>
    <circle cx="${cx}" cy="${cy}" r="46" fill="none" stroke="${CERT_GOLD_LIGHT}" stroke-width=".8"/>
    <circle cx="${cx}" cy="${cy}" r="27" fill="none" stroke="${CERT_GOLD_LIGHT}" stroke-width=".6"/>
    <path id="certSealArc" d="M${cx-37} ${cy}A37 37 0 1 1 ${cx+37} ${cy}A37 37 0 1 1 ${cx-37} ${cy}" fill="none"/>
    <text fill="${CERT_GOLD_LIGHT}" font-family="Arial,sans-serif" font-size="7.6" font-weight="700"><textPath href="#certSealArc" textLength="226" lengthAdjust="spacing">EXAM CRACK • SELF-STUDY PRACTICE •</textPath></text>
    ${svgBrandMark(cx-17,cy-21,34)}
    <text x="${cx}" y="${cy+21}" text-anchor="middle" fill="${CERT_GOLD_LIGHT}" font-family="Georgia,serif" font-size="9" font-weight="700" letter-spacing="1">${year}</text>
  </g>`;
}
function buildPracticeCertificateSvg(report,name,issued) {
  const learner=escapeMarkup((issued?.name||name).trim()||"Exam Crack Learner");
  const date=escapeMarkup(formatProgressDate(issued?.issuedAt||report.generatedAt));
  if(issued) report={...report,practiceCount:issued.practiceCount,mockCount:issued.mockCount,practiceAccuracy:issued.practiceAccuracy};
  const issuedDate=new Date(issued?.issuedAt||report.generatedAt||Date.now());
  const year=Number.isNaN(issuedDate.getTime())?new Date().getFullYear():issuedDate.getFullYear();
  const idLine=issued?`Certificate ID  ${escapeMarkup(issued.id)}`:"Certificate ID assigned when downloaded";
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="792" viewBox="0 0 1120 792" role="img" aria-labelledby="certificateTitle certificateDescription">
  <title id="certificateTitle">Certificate of self-study practice</title>
  <desc id="certificateDescription">A non-official certificate recognising independent practice in Exam Crack.</desc>
  <defs>
    <linearGradient id="certGoldRule" x1="0" x2="1">
      <stop offset="0" stop-color="${CERT_GOLD}" stop-opacity="0"/><stop offset=".5" stop-color="${CERT_GOLD}"/><stop offset="1" stop-color="${CERT_GOLD}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1120" height="792" fill="${CERT_NAVY}"/>
  <rect x="20" y="20" width="1080" height="752" rx="6" fill="#fbfaf4"/>
  <rect x="36" y="36" width="1048" height="720" fill="none" stroke="${CERT_GOLD}" stroke-width="2"/>
  <rect x="44" y="44" width="1032" height="704" fill="none" stroke="${CERT_GOLD}" stroke-width=".8"/>
  ${certificateRosette(560,400)}
  ${certificateCorners()}
  ${certificateBrand()}
  <text x="560" y="186" text-anchor="middle" fill="${CERT_NAVY}" font-family="Georgia,'Times New Roman',serif" font-size="46" font-weight="700" letter-spacing="12">CERTIFICATE</text>
  <path d="M318 214h94M708 214h94" stroke="${CERT_GOLD}" stroke-width="1.2"/>
  <text x="560" y="219" text-anchor="middle" fill="${CERT_GOLD}" font-family="Arial,sans-serif" font-size="14" font-weight="700" letter-spacing="5">OF SELF-STUDY PRACTICE</text>
  <text x="560" y="268" text-anchor="middle" fill="#5b6670" font-family="Georgia,serif" font-size="17" font-style="italic">This certificate is proudly presented to</text>
  <text x="560" y="334" text-anchor="middle" fill="#1b2f17" font-family="Georgia,'Times New Roman',serif" font-size="50" font-style="italic" font-weight="700">${learner}</text>
  <rect x="290" y="354" width="540" height="1.6" fill="url(#certGoldRule)"/>
  <text x="560" y="392" text-anchor="middle" fill="#33434c" font-family="Arial,sans-serif" font-size="16">in recognition of independent exam-preparation practice</text>
  <text x="560" y="416" text-anchor="middle" fill="#33434c" font-family="Arial,sans-serif" font-size="16">and continued effort to build subject confidence.</text>
  <rect x="300" y="440" width="520" height="70" rx="10" fill="#f3f5e8" stroke="#e0e6c9"/>
  <path d="M473 454v42M647 454v42" stroke="#d9dfc0"/>
  <g font-family="Arial,sans-serif" text-anchor="middle">
    <text x="387" y="478" fill="${CERT_NAVY}" font-size="24" font-weight="700">${report.practiceCount}</text>
    <text x="387" y="497" fill="#66717a" font-size="10" letter-spacing="1.4">PRACTICE ANSWERS</text>
    <text x="560" y="478" fill="${CERT_NAVY}" font-size="24" font-weight="700">${report.mockCount}</text>
    <text x="560" y="497" fill="#66717a" font-size="10" letter-spacing="1.4">MOCK TESTS</text>
    <text x="733" y="478" fill="${CERT_NAVY}" font-size="24" font-weight="700">${report.practiceAccuracy}%</text>
    <text x="733" y="497" fill="#66717a" font-size="10" letter-spacing="1.4">PRACTICE ACCURACY</text>
  </g>
  <g text-anchor="middle">
    <g transform="rotate(-4 250 612)">
      <path d="${CERT_SIGNATURE_PATH}" fill="#1c2f66"/>
      <path d="M156 641C204 633 262 646 318 637S362 630 372 626" fill="none" stroke="#1c2f66" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M332 646C344 643 356 641 366 640" fill="none" stroke="#1c2f66" stroke-width="1" stroke-linecap="round" opacity=".7"/>
    </g>
    <path d="M150 652h200" stroke="${CERT_NAVY}" stroke-width="1"/>
    <text x="250" y="674" fill="${CERT_NAVY}" font-family="Arial,sans-serif" font-size="13" font-weight="700">Exam Crack Learning Team</text>
    <text x="250" y="692" fill="#66717a" font-family="Arial,sans-serif" font-size="11" letter-spacing=".5">Authorised signature</text>
    <text x="870" y="628" fill="${CERT_NAVY}" font-family="Georgia,serif" font-size="20">${date}</text>
    <path d="M770 652h200" stroke="${CERT_NAVY}" stroke-width="1"/>
    <text x="870" y="674" fill="${CERT_NAVY}" font-family="Arial,sans-serif" font-size="13" font-weight="700">Date of issue</text>
    <text x="870" y="692" fill="#66717a" font-family="Arial,sans-serif" font-size="11" letter-spacing=".5">${idLine}</text>
  </g>
  ${certificateSeal(560,604,year)}
  <text x="560" y="734" text-anchor="middle" fill="#7a838a" font-family="Arial,sans-serif" font-size="10.5" letter-spacing=".3">Self-study participation only · Not an official qualification, government certificate or exam result</text>
</svg>`;
}
function downloadProgressFile(filename,content,type) {
  const url=URL.createObjectURL(new Blob([content],{type}));
  const link=document.createElement("a");
  link.href=url;
  link.download=filename;
  link.style.display="none";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function printProgress(view) {
  document.body.dataset.printView=view;
  window.addEventListener("afterprint",()=>delete document.body.dataset.printView,{once:true});
  window.print();
}
function showProgress() {
  const pane=$("progressBody");
  pane.replaceChildren();
  const report=buildProgressSnapshot();
  const date=report.generatedAt.toISOString().slice(0,10);
  const reportView=add(pane,"section",undefined,"progress-report");
  reportView.id="progressReport";
  const brand=add(reportView,"div",undefined,"progress-report-brand");
  const logo=add(brand,"img");
  logo.src="assets/brand/logo-full.webp?v=1";
  logo.alt="Exam Crack";
  logo.width=900;
  logo.height=300;
  const brandText=add(brand,"div");
  add(brandText,"strong","Exam Crack · Learning progress report");
  add(brandText,"span",`Generated ${formatProgressDate(report.generatedAt)} · ${serverAccounts?"Saved to your Exam Crack account":"Stored in this browser"}`);
  const stats=add(reportView,"div",undefined,"progress-dashboard");
  [
    ["Practice",report.practiceCount+" answers"],
    ["Accuracy",report.practiceAccuracy+"%"],
    ["Mocks",report.mockCount+" tests"],
    ["Mock average",report.mockAverage+"%"]
  ].forEach(([label,value])=>{
    const stat=add(stats,"div",undefined,"progress-stat");
    add(stat,"strong",value);
    add(stat,"span",label);
  });
  const exportBlock=add(reportView,"div",undefined,"progress-export");
  const printActions=add(exportBlock,"div",undefined,"progress-actions");
  button(printActions,"Save report as PDF",()=>printProgress("report"),"primary");
  add(exportBlock,"p","In the print dialog, choose Save as PDF to create your PDF file.","progress-export-note");
  const insightSection=add(reportView,"section",undefined,"progress-report-section");
  add(insightSection,"h3","Strengths & focus areas");
  add(insightSection,"p","Focus signals use at least 3 questions in a subject; mock questions left unanswered count as missed. Interview answers are not stored or included.","privacy-note");
  const insights=add(insightSection,"div",undefined,"progress-insights");
  const focus=add(insights,"div",undefined,"progress-insight");
  add(focus,"h4","Focus next");
  if(report.focusTopics.length) {
    const list=add(focus,"ul");
    report.focusTopics.forEach(row=>add(list,"li",`${topics[row.topic]||row.topic} · ${row.accuracy}% (${row.correct}/${row.attempts})`));
  } else add(focus,"p",report.topicRows.length?"No subject has met the focus threshold yet. Keep practising for a more reliable trend.":"No subject results recorded yet.");
  const strengths=add(insights,"div",undefined,"progress-insight");
  add(strengths,"h4","Current strengths");
  if(report.strongTopics.length) {
    const list=add(strengths,"ul");
    report.strongTopics.forEach(row=>add(list,"li",`${topics[row.topic]||row.topic} · ${row.accuracy}% (${row.correct}/${row.attempts})`));
  } else add(strengths,"p",report.topicRows.length?"No subject has met the strength threshold yet.":"No subject results recorded yet.");
  const topicsSection=add(reportView,"section",undefined,"progress-report-section");
  add(topicsSection,"h3","Subject performance");
  appendProgressTable(topicsSection,["Subject","Questions","Correct","Accuracy","Signal"],report.topicRows.map(row=>[
    topics[row.topic]||row.topic,row.attempts,row.correct,row.accuracy+"%",row.attempts<3?"More data needed":row.accuracy<60?"Focus area":row.accuracy>=80?"Strong":"On track"
  ]),"No subject results recorded yet.");
  const examsSection=add(reportView,"section",undefined,"progress-report-section");
  add(examsSection,"h3","Performance by exam");
  appendProgressTable(examsSection,["Exam","Practice answers","Accuracy","Mocks","Mock average"],report.examRows.map(row=>[
    row.name,row.practiceAnswers,row.practiceAccuracy+"%",row.mocks,row.mocks?row.mockAverage+"%":"—"
  ]),"No exam activity recorded yet.");
  const historySection=add(reportView,"section",undefined,"progress-report-section");
  add(historySection,"h3","Recent mock tests");
  appendProgressTable(historySection,["Exam","Score","Date"],report.recentMocks.map(row=>[
    row.exam||"Unknown exam",`${Number(row.hits)||0}/${Number(row.total)||10}`,row.recordedAt?formatProgressDate(row.recordedAt):"Date not recorded"
  ]),"Completed mock scores will appear here.");
  const certificate=add(pane,"section",undefined,"progress-report-section certificate-block");
  certificate.id="certificateBlock";
  add(certificate,"h3","Practice certificate");
  add(certificate,"p","A personal self-study participation certificate based on your saved activity. It is not an official exam qualification or recruitment credential.","certificate-note");
  const nameLabel=add(certificate,"label",undefined,"certificate-name");
  add(nameLabel,"span","Name on certificate");
  const nameInput=add(nameLabel,"input");
  nameInput.id="certificateName";
  nameInput.type="text";
  nameInput.maxLength=60;
  nameInput.autocomplete="name";
  nameInput.placeholder="Enter your name";
  nameInput.setAttribute("aria-label","Name to print on the certificate");
  if(serverAccounts&&currentLearner) nameInput.value=currentLearner.name;
  const preview=add(certificate,"div",undefined,"certificate-preview");
  const certificateImage=add(preview,"img");
  certificateImage.alt="Preview of your Exam Crack self-study certificate";
  let issued=null;
  const refreshCertificate=()=>{
    if(issued&&issued.name!==(nameInput.value.trim()||currentLearner?.name)) issued=null;
    certificateImage.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(buildPracticeCertificateSvg(report,nameInput.value,issued));
  };
  nameInput.oninput=refreshCertificate;
  refreshCertificate();
  if(!certificateLogoDataUrl) loadCertificateLogo().then(url=>{ if(url) refreshCertificate(); });
  const certificateActions=add(certificate,"div",undefined,"progress-actions certificate-controls");
  const certificateStatus=add(certificate,"p","","certificate-note");
  certificateStatus.setAttribute("role","status");
  // With server accounts every certificate gets a unique ID that the admin console records.
  async function issueCertificate() {
    if(!serverAccounts) return true;
    if(issued) return true;
    certificateStatus.textContent="Issuing your certificate…";
    try {
      await flushSync();
      const result=await learnerApi("/api/learner/certificates",{name:nameInput.value.trim()});
      issued=result.certificate;
      refreshCertificate();
      await certificateImage.decode().catch(()=>{});
      certificateStatus.textContent=`Certificate ID ${issued.id} has been recorded on your account.`;
      return true;
    } catch(error) {
      certificateStatus.textContent=error.status?error.message:"Could not reach Exam Crack to issue the certificate. Please try again.";
      return false;
    }
  }
  const downloadCertificate=button(certificateActions,"Download certificate (.svg)",async()=>{
    if(!await issueCertificate()) return;
    downloadProgressFile(`exam-crack-practice-certificate-${date}.svg`,buildPracticeCertificateSvg(report,nameInput.value,issued),"image/svg+xml;charset=utf-8");
  },"primary");
  const printCertificate=button(certificateActions,"Print certificate",async()=>{
    if(await issueCertificate()) printProgress("certificate");
  });
  downloadCertificate.disabled=!report.hasActivity;
  printCertificate.disabled=!report.hasActivity;
  add(certificate,"p",report.hasActivity
    ?"Use Print to print directly or choose Save as PDF in the browser's print dialog."
    :"Complete at least one checked practice answer or mock test to unlock the participation certificate.","certificate-note");
  $("progress").showModal();
}
const interviewTab=add(document.querySelector(".bar nav"),"button");
interviewTab.id="interviewTab";
interviewTab.type="button";
interviewTab.setAttribute("aria-pressed","false");
interviewTab.append(svgIcon("interview"));
add(interviewTab,"span","Interview","button-label");
interviewTab.onclick=()=>setMode("interview");
buildInterviewHero();
animateActionLabels();
$("practiceTab").onclick=()=>setMode("practice");
$("mockTab").onclick=()=>setMode("mock");
$("search").oninput=renderCatalog;
$("progressBtn").onclick=showProgress;
document.querySelectorAll("[data-footer-mode]").forEach(link=>link.onclick=()=>{
  if(!document.body.classList.contains("authenticated")) {
    openAuthDialog("signup");
    return;
  }
  link.blur();
  const next=link.dataset.footerMode;
  if(next===mode) $("catalog").scrollIntoView({behavior:"smooth"});
  else setMode(next);
});
document.querySelectorAll('.footer-study-links a[href="#catalog"]').forEach(link=>{
  link.onclick=event=>{
    if(!document.body.classList.contains("authenticated")) {
      event.preventDefault();
      openAuthDialog("signup");
    }
  };
});
$("footerCta").onclick=()=>{
  if(!document.body.classList.contains("authenticated")) {
    openAuthDialog("signup");
    return;
  }
  $("catalog").scrollIntoView({behavior:"smooth"});
};
document.querySelector("[data-footer-progress]").onclick=()=>{
  if(!document.body.classList.contains("authenticated")) {
    openAuthDialog("signup");
    return;
  }
  $("progressBtn").click();
};
function setupSectionReveals() {
  const sections=[...document.querySelectorAll(
    "#landing > section, #home > section, footer > .footer-cta, footer > .footer-main, footer > .footer-bottom"
  )];
  sections.forEach(section=>{
    section.classList.add("reveal-section");
    section.querySelectorAll(".landing-benefit-card,.landing-mode-card,.landing-testimonial-card,.journey-steps li").forEach((item,index)=>{
      item.style.setProperty("--reveal-order",index);
    });
  });
  const revealAll=()=>sections.forEach(section=>section.classList.add("is-revealed"));
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches||!("IntersectionObserver" in window)) {
    revealAll();
    return;
  }
  // Reveal as soon as any part of a section enters the screen. A percentage threshold never
  // fires for sections taller than the screen (the exam catalogue is ~13,000px on phones).
  const observer=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(!entry.isIntersecting) return;
      entry.target.classList.add("is-revealed");
      observer.unobserve(entry.target);
    });
  },{rootMargin:"0px 0px -6% 0px",threshold:0});
  sections.forEach(section=>observer.observe(section));
  // Safety net: anything already above the bottom of the screen (fast scrolls, jumps, restored scroll) is shown too.
  const revealPassed=()=>sections.forEach(section=>{
    if(!section.classList.contains("is-revealed")&&section.getBoundingClientRect().top<window.innerHeight) {
      section.classList.add("is-revealed");
      observer.unobserve(section);
    }
  });
  window.addEventListener("scroll",revealPassed,{passive:true});
  window.addEventListener("pageshow",revealPassed);
  requestAnimationFrame(revealPassed);
}
function setupTestimonialCarousel() {
  const carousel=$("landingTestimonialCarousel");
  const track=$("landingTestimonialTrack");
  const controls=$("testimonialControls");
  const pagination=$("testimonialPagination");
  const previous=$("testimonialPrevious");
  const next=$("testimonialNext");
  if(!carousel||!track||!controls||!pagination||!previous||!next) return;

  let cards=[];
  const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
  let pageStarts=[];
  let pageOffsets=[];
  let visibleCount=1;
  let currentPage=0;
  let scrollFrame=0;
  let resizeFrame=0;

  function updateControls() {
    [...pagination.children].forEach((button,index)=>{
      button.setAttribute("aria-current",String(index===currentPage));
      button.setAttribute("aria-label",`Show slides ${pageStarts[index]+1} to ${Math.min(cards.length,pageStarts[index]+visibleCount)}`);
    });
  }
  function goToPage(index) {
    if(!pageOffsets.length) return;
    currentPage=(index+pageOffsets.length)%pageOffsets.length;
    updateControls();
    track.scrollTo({
      left:pageOffsets[currentPage],
      behavior:reducedMotion.matches?"auto":"smooth"
    });
  }
  function syncPageToScroll() {
    const scrollLeft=track.scrollLeft;
    let nearestPage=0;
    let nearestDistance=Infinity;
    pageOffsets.forEach((offset,index)=>{
      const distance=Math.abs(offset-scrollLeft);
      if(distance<nearestDistance) {
        nearestDistance=distance;
        nearestPage=index;
      }
    });
    if(nearestPage!==currentPage) {
      currentPage=nearestPage;
      updateControls();
    }
  }
  function rebuildPages() {
    cards=[...track.querySelectorAll(".landing-testimonial-card")];
    if(!cards.length) {
      pageStarts=[];
      pageOffsets=[];
      pagination.replaceChildren();
      controls.hidden=true;
      return;
    }
    const gap=parseFloat(getComputedStyle(track).columnGap)||0;
    const cardWidth=cards[0].getBoundingClientRect().width;
    if(!track.clientWidth||!cardWidth) return;
    visibleCount=Math.max(1,Math.min(cards.length,Math.floor((track.clientWidth+gap)/(cardWidth+gap))));
    const lastStart=Math.max(0,cards.length-visibleCount);
    pageStarts=[];
    for(let start=0;start<cards.length;start+=visibleCount) {
      pageStarts.push(Math.min(start,lastStart));
    }
    pageStarts=[...new Set(pageStarts)];
    pageOffsets=pageStarts.map(start=>{
      const trackRect=track.getBoundingClientRect();
      const cardRect=cards[start].getBoundingClientRect();
      return Math.max(0,cardRect.left-trackRect.left+track.scrollLeft-track.clientLeft);
    });
    currentPage=Math.min(currentPage,pageStarts.length-1);

    if(pagination.children.length!==pageStarts.length) {
      pagination.replaceChildren(...pageStarts.map((start,index)=>{
        const button=document.createElement("button");
        button.className="testimonial-dot";
        button.type="button";
        button.addEventListener("click",()=>goToPage(index));
        return button;
      }));
    }
    controls.hidden=pageStarts.length<2;
    syncPageToScroll();
    updateControls();
  }

  previous.addEventListener("click",()=>goToPage(currentPage-1));
  next.addEventListener("click",()=>goToPage(currentPage+1));
  track.addEventListener("scroll",()=>{
    if(scrollFrame) return;
    scrollFrame=window.requestAnimationFrame(()=>{
      scrollFrame=0;
      syncPageToScroll();
    });
  },{passive:true});
  track.addEventListener("keydown",event=>{
    const destinations={ArrowLeft:currentPage-1,ArrowRight:currentPage+1,Home:0,End:pageStarts.length-1};
    if(!Object.prototype.hasOwnProperty.call(destinations,event.key)) return;
    event.preventDefault();
    goToPage(destinations[event.key]);
  });
  window.addEventListener("resize",()=>{
    if(resizeFrame) window.cancelAnimationFrame(resizeFrame);
    resizeFrame=window.requestAnimationFrame(()=>{
      resizeFrame=0;
      rebuildPages();
    });
  });
  refreshTestimonialCarousel=()=>{
    currentPage=0;
    track.scrollLeft=0;
    rebuildPages();
  };
  rebuildPages();
}
setupSectionReveals();
setupTestimonialCarousel();
$("footerYear").textContent=new Date().getFullYear();
$("examTrackCount").textContent=String(exams.length);
$("questionLanguageCount").textContent=String(questionLanguages.length);
renderCatalog();
initializeLocalAuth();
initializeNewsletter();
loadPublicSettings();
const backToTop=$("backToTop");
backToTop.onclick=()=>window.scrollTo({
  top:0,
  behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"
});

let slideIndex=0;
let slideTimer=null;
const heroSlides=[...document.querySelectorAll(".hero-slide")];
const slideDots=[...document.querySelectorAll(".slider-dots button")];
function showSlide(index) {
  slideIndex=(index+heroSlides.length)%heroSlides.length;
  heroSlides.forEach((slide,i)=>slide.classList.toggle("active",i===slideIndex));
  slideDots.forEach((dot,i)=>{
    dot.classList.toggle("active",i===slideIndex);
    dot.setAttribute("aria-selected",String(i===slideIndex));
  });
}
function restartSlider() {
  clearInterval(slideTimer);
  if(mode==="practice" && !home.hidden && !document.hidden && !$("heroSlider").matches(":hover") &&
    !$("heroSlider").contains(document.activeElement) &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    slideTimer=setInterval(()=>showSlide(slideIndex+1),6000);
  }
}
slideDots.forEach(dot=>dot.onclick=()=>{showSlide(Number(dot.dataset.slide));restartSlider();});
document.querySelectorAll(".hero-next").forEach(button=>button.onclick=()=>{
  const action=button.dataset.action;
  if(action==="next" || action==="catalog") $("catalog").scrollIntoView({behavior:"smooth"});
  if(action==="mock") setMode("mock");
});
$("heroSlider").onmouseenter=()=>clearInterval(slideTimer);
$("heroSlider").onmouseleave=restartSlider;
$("heroSlider").onfocusin=()=>clearInterval(slideTimer);
$("heroSlider").onfocusout=event=>{
  if(!$("heroSlider").contains(event.relatedTarget)) restartSlider();
};
document.addEventListener("visibilitychange",restartSlider);
restartSlider();

const siteHeader=document.querySelector("header");
let headerFrame=0;
window.addEventListener("scroll",()=>{
  if(headerFrame) return;
  headerFrame=requestAnimationFrame(()=>{
    siteHeader.classList.toggle("scrolled",window.scrollY>16);
    backToTop.classList.toggle("is-visible",window.scrollY>360);
    headerFrame=0;
  });
},{passive:true});
siteHeader.classList.toggle("scrolled",window.scrollY>16);
backToTop.classList.toggle("is-visible",window.scrollY>360);
// The latest-updates strip sticks right under the header, whatever height the header has on this screen.
const syncHeaderHeight=()=>document.documentElement.style.setProperty("--header-h",`${siteHeader.getBoundingClientRect().height}px`);
syncHeaderHeight();
if("ResizeObserver" in window) new ResizeObserver(syncHeaderHeight).observe(siteHeader);

if(window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
  const field=document.createElement("canvas");
  field.id="ambient-field";
  field.setAttribute("aria-hidden","true");
  document.body.prepend(field);
  const context=field.getContext("2d");
  if(context) {
    const pointer={x:0,y:0,active:false};
    const studySymbols=[...document.querySelectorAll(".ambient-study-symbol")];
    let points=[];
    let width=0,height=0,frame=0,dpr=1,columns=0,rows=0;
    const spacing=112;
    function moveStudySymbols(x,y) {
      const radius=235;
      studySymbols.forEach(symbol=>{
        const bounds=symbol.getBoundingClientRect();
        const dx=bounds.left+bounds.width/2-x;
        const dy=bounds.top+bounds.height/2-y;
        const distance=Math.hypot(dx,dy)||1;
        if(distance>=radius) {
          symbol.style.translate="0 0";
          return;
        }
        const shift=(1-distance/radius)*64;
        symbol.style.translate=`${dx/distance*shift}px ${dy/distance*shift}px`;
      });
    }
    function returnStudySymbols() {
      studySymbols.forEach(symbol=>{symbol.style.translate="0 0";});
    }
    function drawField() {
      context.clearRect(0,0,width,height);
      // Pale lime/cyan vanish on the light background, so light mode draws darker tints.
      const light=document.documentElement.dataset.theme==="light";
      points.forEach(point=>{
        const radius=point.depth*(point.spark?2.2:1.05);
        const color=point.lime?(light?"98,145,22":"215,250,121"):(light?"13,107,104":"165,230,229");
        context.strokeStyle=`rgba(${color},${light?(point.spark?.36:.3):(point.spark?.24:.2)})`;
        context.fillStyle=`rgba(${color},${light?(point.lime?.5:.34):(point.lime?.38:.31)})`;
        context.lineWidth=.8;
        if(point.spark) {
          context.beginPath();
          context.moveTo(point.x-radius*2,point.y);
          context.lineTo(point.x+radius*2,point.y);
          context.moveTo(point.x,point.y-radius*2);
          context.lineTo(point.x,point.y+radius*2);
          context.stroke();
        } else {
          context.beginPath();
          context.arc(point.x,point.y,radius,0,Math.PI*2);
          context.fill();
        }
      });
    }
    function resizeField() {
      dpr=Math.min(window.devicePixelRatio||1,1.5);
      width=window.innerWidth;
      height=window.innerHeight;
      field.width=Math.round(width*dpr);
      field.height=Math.round(height*dpr);
      context.setTransform(dpr,0,0,dpr,0,0);
      points=[];
      columns=Math.ceil(width/spacing);
      rows=Math.ceil(height/spacing);
      for(let row=0;row<rows;row++) {
        for(let column=0;column<columns;column++) {
          const x=(column+.5)*spacing+(Math.random()-.5)*spacing*.62;
          const y=(row+.5)*spacing+(Math.random()-.5)*spacing*.62;
          points.push({x,y,homeX:x,homeY:y,vx:0,vy:0,depth:.65+Math.random()*.75,lime:Math.random()<.16,spark:Math.random()<.24});
        }
      }
      drawField();
    }
    function animateField() {
      frame=0;
      let settling=false;
      points.forEach(point=>{
        let forceX=0,forceY=0;
        if(pointer.active) {
          const dx=point.x-pointer.x,dy=point.y-pointer.y;
          const distance=Math.hypot(dx,dy)||1;
          const radius=145*point.depth;
          if(distance<radius) {
            const strength=(1-distance/radius)*.9;
            forceX=dx/distance*strength;
            forceY=dy/distance*strength;
          }
        }
        const spring=pointer.active?.018:.055;
        const damping=pointer.active?.12:.2;
        point.vx+=(point.homeX-point.x)*spring+forceX-point.vx*damping;
        point.vy+=(point.homeY-point.y)*spring+forceY-point.vy*damping;
        point.x+=point.vx;
        point.y+=point.vy;
        const distanceFromHome=Math.abs(point.homeX-point.x)+Math.abs(point.homeY-point.y);
        const motion=Math.abs(point.vx)+Math.abs(point.vy);
        if(!pointer.active&&distanceFromHome+motion<.35) {
          point.x=point.homeX;
          point.y=point.homeY;
          point.vx=0;
          point.vy=0;
          return;
        }
        if(pointer.active?motion>.035:distanceFromHome+motion>.16) settling=true;
      });
      drawField();
      if(settling) frame=requestAnimationFrame(animateField);
    }
    function wakeField() {
      if(!frame) frame=requestAnimationFrame(animateField);
    }
    window.addEventListener("pointermove",event=>{
      pointer.x=event.clientX;
      pointer.y=event.clientY;
      pointer.active=true;
      moveStudySymbols(pointer.x,pointer.y);
      wakeField();
    },{passive:true});
    document.addEventListener("pointerleave",()=>{
      pointer.active=false;
      returnStudySymbols();
      wakeField();
    });
    window.addEventListener("blur",()=>{
      pointer.active=false;
      returnStudySymbols();
      wakeField();
    });
    window.addEventListener("resize",resizeField,{passive:true});
    window.addEventListener("examcrack:themechange",drawField);
    document.addEventListener("visibilitychange",()=>{
      if(document.hidden) {
        pointer.active=false;
        returnStudySymbols();
        if(frame) cancelAnimationFrame(frame);
        frame=0;
      } else {
        wakeField();
      }
    });
    resizeField();
  }
}

if(window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
  const cursorRing=document.createElement("span");
  cursorRing.className="cursor-ring";
  cursorRing.setAttribute("aria-hidden","true");
  const cursorOrbit=document.createElement("span");
  cursorOrbit.className="cursor-ring-orbit";
  cursorRing.append(cursorOrbit);
  document.body.append(cursorRing);
  let cursorFrame=0;
  let pointerX=0;
  let pointerY=0;
  document.addEventListener("pointermove",event=>{
    pointerX=event.clientX;
    pointerY=event.clientY;
    if(cursorFrame) return;
    cursorFrame=requestAnimationFrame(()=>{
      cursorRing.style.setProperty("--cursor-x",`${pointerX}px`);
      cursorRing.style.setProperty("--cursor-y",`${pointerY}px`);
      cursorRing.classList.add("is-visible");
      cursorFrame=0;
    });
  },{passive:true});
  document.addEventListener("pointerleave",()=>cursorRing.classList.remove("is-visible"));
  window.addEventListener("blur",()=>cursorRing.classList.remove("is-visible"));
}

// Light / dark theme. The choice is saved in this browser; an inline script in <head> applies it before first paint.
const THEME_KEY="examcrack-theme";
function applyTheme(theme) {
  const light=theme==="light";
  if(light) document.documentElement.dataset.theme="light";
  else delete document.documentElement.dataset.theme;
  const toggle=$("themeToggle");
  const label=light?"Switch to dark mode":"Switch to light mode";
  toggle.setAttribute("aria-label",label);
  toggle.title=label;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content",light?"#f4f6f1":"#101319");
  // The background canvas repaints itself in the new colours.
  window.dispatchEvent(new Event("examcrack:themechange"));
}
applyTheme(document.documentElement.dataset.theme==="light"?"light":"dark");
$("themeToggle").addEventListener("click",()=>{
  const next=document.documentElement.dataset.theme==="light"?"dark":"light";
  applyTheme(next);
  try { localStorage.setItem(THEME_KEY,next); } catch {}
});

// Landing hero keypoint tabs (WAI-ARIA tabs pattern: click, arrow keys, Home and End).
(()=>{
  const tablist=document.querySelector(".welcome-tablist");
  if(!tablist) return;
  const tabs=[...tablist.querySelectorAll('[role="tab"]')];
  function selectTab(tab,focus) {
    tabs.forEach(item=>{
      const selected=item===tab;
      item.setAttribute("aria-selected",String(selected));
      item.tabIndex=selected?0:-1;
      const panel=document.getElementById(item.getAttribute("aria-controls"));
      if(panel) panel.hidden=!selected;
    });
    if(focus) tab.focus();
  }
  const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
  const hoverCapable=window.matchMedia("(hover: hover) and (pointer: fine)");
  let autoAdvance=null;
  const pauseAutoAdvance=()=>{clearInterval(autoAdvance);autoAdvance=null;};
  const hasPauseReason=()=>reducedMotion.matches||document.hidden
    ||(hoverCapable.matches&&tablist.matches(":hover"))
    ||Boolean(tablist.querySelector(":focus-visible"));
  function startAutoAdvance() {
    pauseAutoAdvance();
    if(hasPauseReason()) return;
    autoAdvance=window.setInterval(()=>{
      if(hasPauseReason()) {
        pauseAutoAdvance();
        return;
      }
      const current=tabs.findIndex(tab=>tab.getAttribute("aria-selected")==="true");
      selectTab(tabs[(current+1)%tabs.length],false);
    },4200);
  }
  tabs.forEach(tab=>tab.addEventListener("click",()=>{
    selectTab(tab,false);
    startAutoAdvance();
  }));
  tablist.addEventListener("mouseenter",pauseAutoAdvance);
  tablist.addEventListener("mouseleave",startAutoAdvance);
  tablist.addEventListener("focusin",pauseAutoAdvance);
  tablist.addEventListener("focusout",event=>{
    if(!tablist.contains(event.relatedTarget)) startAutoAdvance();
  });
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden) pauseAutoAdvance();
    else startAutoAdvance();
  });
  reducedMotion.addEventListener?.("change",()=>{
    if(reducedMotion.matches) pauseAutoAdvance();
    else startAutoAdvance();
  });
  tablist.addEventListener("keydown",event=>{
    const index=tabs.indexOf(document.activeElement);
    if(index<0) return;
    const next={ArrowRight:index+1,ArrowLeft:index-1,Home:0,End:tabs.length-1}[event.key];
    if(next===undefined) return;
    event.preventDefault();
    selectTab(tabs[(next+tabs.length)%tabs.length],true);
  });
  startAutoAdvance();
})();

// Landing "inside your account" tour: real app screens that play like a short video.
// The active step's progress bar is a CSS animation; when it ends the tour moves on, so pausing
// the animation (button, hover, off-screen) pauses the tour without a separate timer.
(()=>{
  const tour=document.querySelector(".tour");
  if(!tour) return;
  const tabs=[...tour.querySelectorAll('[role="tab"]')];
  const screens=[...tour.querySelectorAll(".tour-screen")];
  const panel=document.getElementById("tourPanel");
  const play=document.getElementById("tourPlay");
  let index=0;
  function show(next,focus) {
    index=(next+tabs.length)%tabs.length;
    tabs.forEach((tab,i)=>{
      const selected=i===index;
      tab.setAttribute("aria-selected",String(selected));
      tab.tabIndex=selected?0:-1;
    });
    panel.setAttribute("aria-labelledby",tabs[index].id);
    screens.forEach(screen=>{
      const active=Number(screen.dataset.tourIndex)===index;
      screen.classList.toggle("is-active",active);
      if(active) screen.removeAttribute("aria-hidden");
      else screen.setAttribute("aria-hidden","true");
    });
    if(focus) tabs[index].focus();
  }
  tabs.forEach((tab,i)=>tab.addEventListener("click",()=>show(i,false)));
  tour.querySelector(".tour-steps").addEventListener("keydown",event=>{
    const step={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[event.key];
    if(step) { event.preventDefault(); show(index+step,true); }
    else if(event.key==="Home") { event.preventDefault(); show(0,true); }
    else if(event.key==="End") { event.preventDefault(); show(tabs.length-1,true); }
  });
  tour.addEventListener("animationend",event=>{
    if(event.animationName==="tourFill") show(index+1,false);
  });
  play?.addEventListener("click",()=>{
    const paused=tour.classList.toggle("is-paused");
    const label=paused?"Play the tour":"Pause the tour";
    play.setAttribute("aria-label",label);
    play.title=label;
  });
  if("IntersectionObserver" in window) {
    new IntersectionObserver(([entry])=>tour.classList.toggle("is-offscreen",!entry.isIntersecting),{threshold:.25}).observe(tour);
  }
})();

renderLandingNotices();

// Service worker: repeat visits load from the device; pages are always fetched fresh when online (see /sw.js).
if("serviceWorker" in navigator&&window.isSecureContext&&location.protocol.startsWith("http")) {
  window.addEventListener("load",()=>{
    // Relative path, so it also works when the site lives in a sub-folder (GitHub Pages: /exam-crack/).
    navigator.serviceWorker.register("sw.js").catch(()=>{});
  });
}
