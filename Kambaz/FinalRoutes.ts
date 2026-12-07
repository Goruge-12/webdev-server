import type { Express, Request, Response } from 'express';
import { randomUUID, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import mongoose from 'mongoose';
import CourseImage from './CourseImageModel';
import { courses, modules } from '../Database/index';
const hash = (p:string,s:string) => scryptSync(p,s,64).toString('hex');
const makeUser = (username:string,password:string,role:string) => {const salt=randomBytes(16).toString('hex');return {_id:randomUUID(),username,role,firstName:'',lastName:'',salt,hash:hash(password,salt)};};
// Persist application state in MongoDB; load before registering routes.
const State = mongoose.model('KambazState', new mongoose.Schema({ _id: String, data: mongoose.Schema.Types.Mixed }, { versionKey: false }), 'kambaz_state');
let db:any;
let pending = Promise.resolve();
export async function initializeState(){
 const saved = await State.findById('main').lean();
 db = saved?.data || {users:[],sessions:{},owners:{},enrollments:{},quizzes:[],attempts:{},courses,modules};
 if(db.courses!==courses) courses.splice(0,courses.length,...db.courses);
 if(db.modules!==modules) modules.splice(0,modules.length,...db.modules);
 db.courses=courses; db.modules=modules;
}
function save(){
 const snapshot=JSON.parse(JSON.stringify(db));
 pending=pending.catch(()=>{}).then(async()=>{await State.updateOne({_id:'main'},{$set:{data:snapshot}},{upsert:true});});
 pending.catch(error=>console.error('MongoDB write failed',error));
}
const safe=(u:any)=>{const {hash,salt,...rest}=u;return rest;};
const user=(req:Request)=>db.users.find((u:any)=>u._id===db.sessions[req.headers.authorization?.replace(/^Bearer /,'')||'']);
const owner=(u:any,c:string)=>u?.role==='FACULTY'&&db.owners[c]===u._id;
const isPublished = (c: string) =>
  courses.some(course =>
    course._id === c &&
    (course as { published?: boolean }).published !== false
  );

const access = (u: any, c: string) =>
  owner(u, c) ||
  (u?.role === 'STUDENT' &&
    isPublished(c) &&
    (db.enrollments[u._id] || []).includes(c));
const fail=(res:Response,status:number,message:string)=>res.status(status).json({message});
const points=(q:any)=>q.questions.reduce((s:number,x:any)=>s+Number(x.points||0),0);
const clean=(q:any)=>({...q,requiresAccessCode:!!q.accessCode,accessCode:'',points:points(q),questions:q.questions.map(({correct,...x}:any)=>x)});
const defaults={title:'New Quiz',description:'',quizType:'Graded Quiz',assignmentGroup:'Quizzes',shuffleAnswers:true,timeLimit:20,multipleAttempts:false,allowedAttempts:1,showCorrectAnswers:true,accessCode:'',oneQuestionAtATime:true,webcamRequired:false,lockQuestions:false,due:'',available:'',until:'',published:false,questions:[]};

const prepareCourseImage = async (
  image: unknown,
  cid: string
): Promise<string> => {
  if (typeof image !== 'string') {
    throw new Error('Invalid image');
  }

  if (image === '' || [
    '/images/reactjs.jpg',
    '/images/nodejs.jpg',
    '/images/mongodb.jpg',
    '/images/teslabot.jpg',
    '/images/USMC.jpeg'
  ].includes(image)) {
    return image;
  }

  if (image === `/api/course-images/${cid}`) {
    if (!await CourseImage.exists({_id: cid})) {
      throw new Error('Image not found');
    }
    return image;
  }

  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(image)) {
    throw new Error('Unsupported image format');
  }

  const buffer = Buffer.from(image.split(',')[1], 'base64');

  if (buffer.length > 500 * 1024) {
    throw new Error('Image exceeds 500 KB');
  }

  const jpeg = buffer[0] === 255 && buffer[1] === 216;
  const png = buffer.subarray(0, 8).equals(
    Buffer.from([137,80,78,71,13,10,26,10])
  );
  const webp = buffer.toString('ascii',0,4) === 'RIFF' &&
    buffer.toString('ascii',8,12) === 'WEBP';

  if (!(
    (image.startsWith('data:image/jpeg;') && jpeg) ||
    (image.startsWith('data:image/png;') && png) ||
    (image.startsWith('data:image/webp;') && webp)
  )) {
    throw new Error('Invalid image content');
  }

  await CourseImage.updateOne(
    {_id: cid},
    {$set: {data: image}},
    {upsert: true}
  );

  return `/api/course-images/${cid}`;
};

export default function FinalRoutes(app:Express){

 app.get('/api/course-images/:cid', async (req, res) => {
   const cid = req.params.cid;
   const course = courses.find(c => c._id === cid);

   if (!course || course.image !== `/api/course-images/${cid}`) {
     return fail(res, 404, 'Image not found');
   }

   try {
     const image = await CourseImage.findById(cid).lean();

     if (!image) {
       return fail(res, 404, 'Image not found');
     }

     const [header, data] = image.data.split(',');
     const mime = header.split(':')[1].split(';')[0];

     res.setHeader('Content-Type', mime);
     res.setHeader('Cache-Control', 'no-store');
     res.setHeader('X-Content-Type-Options', 'nosniff');
     res.send(Buffer.from(data, 'base64'));
   } catch {
     return fail(res, 500, 'Unable to retrieve image');
   }
 });


 const login=(u:any,res:Response)=>{const token=randomBytes(32).toString('hex');db.sessions[token]=u._id;save();res.json({...safe(u),token});};
 app.post('/api/auth/signup',(req,res)=>{const {username,password,role}=req.body;if(typeof username!=='string'||!username.trim()||typeof password!=='string'||!password)return fail(res,400,'Username and password required');if(db.users.some((u:any)=>u.username===username))return fail(res,409,'Username already exists');const u=makeUser(username,password,role==='FACULTY'?'FACULTY':'STUDENT');db.users.push(u);login(u,res);});
 app.post('/api/auth/signin',(req,res)=>{const u=db.users.find((x:any)=>x.username===req.body.username);if(!u||typeof req.body.password!=='string'||!timingSafeEqual(Buffer.from(u.hash,'hex'),Buffer.from(hash(req.body.password,u.salt),'hex')))return fail(res,401,'Invalid credentials');login(u,res);});
 app.use('/api',(req,res,next)=>{if(!/^\/(courses|modules|quizzes|auth|enrollments)(\/|$)/.test(req.path))return next();if(!user(req))return fail(res,401,'Sign in required');next();});
 app.get('/api/auth/profile',(req,res)=>res.json(safe(user(req))));
 app.put('/api/auth/profile',(req,res)=>{const u=user(req);for(const k of ['firstName','lastName','email','dob'])if(typeof req.body[k]==='string')u[k]=req.body[k];save();res.json(safe(u));});
 app.post('/api/auth/signout',(req,res)=>{delete db.sessions[req.headers.authorization?.replace(/^Bearer /,'')||''];save();res.json({ok:true});});
 app.get('/api/enrollments',(req,res)=>res.json(db.enrollments[user(req)._id]||[]));
 app.get('/api/courses/catalog', (req, res) => {
    const u = user(req);
    res.json(courses.filter(c =>
      owner(u, c._id) || isPublished(c._id)
    ));
  });
 app.put('/api/enrollments/:cid',(req,res)=>{const u=user(req);if(u.role!=='STUDENT'||!courses.some(c=>c._id===req.params.cid))return fail(res,403,'Cannot enroll');const set=new Set<string>(db.enrollments[u._id]||[]);if(req.body.enrolled){
      if(!isPublished(req.params.cid))
        return fail(res,403,'Course is unpublished');
      set.add(req.params.cid);
    }else set.delete(req.params.cid);db.enrollments[u._id]=[...set];save();res.json([...set]);});
 app.get('/api/courses',(req,res)=>res.json(courses.filter(c=>access(user(req),c._id))));

 app.post('/api/courses', async (req, res) => {
   const u = user(req);

   if (u.role !== 'FACULTY') {
     return fail(res, 403, 'Faculty only');
   }

   const cid = randomUUID();

   try {
     const image = await prepareCourseImage(
       req.body.image ?? '/images/reactjs.jpg',
       cid
     );

     const c = {
       ...req.body,
       image,
       published: true,
       _id: cid
     };

     courses.push(c);
     db.owners[cid] = u._id;
     save();

     res.status(201).json(c);
   } catch {
     return fail(res, 400, 'Unable to save course image');
   }
 });

 app.put('/api/courses/:cid', async (req, res) => {
   const cid = req.params.cid;

   if (!owner(user(req), cid)) {
     return fail(res, 403, 'Faculty only');
   }

   const course = courses.find(c => c._id === cid);

   if (!course) {
     return fail(res, 404, 'Course not found');
   }

   try {
     const image = await prepareCourseImage(
       req.body.image ?? course.image ?? '',
       cid
     );

     Object.assign(course, {
       ...req.body,
       image,
       _id: cid
     });

     if (image !== `/api/course-images/${cid}`) {
       await CourseImage.deleteOne({_id: cid});
     }

     save();
     res.json(course);
   } catch {
     return fail(res, 400, 'Unable to update course image');
   }
 });



 app.put('/api/courses/:cid/status', (req, res) => {
   const cid = req.params.cid;

   if (!owner(user(req), cid)) {
     return fail(res, 403, 'Faculty only');
   }

   const course = courses.find(c => c._id === cid);

   if (!course) {
     return fail(res, 404, 'Course not found');
   }

   if (typeof req.body.published !== 'boolean') {
     return fail(res, 400, 'Invalid publication status');
   }

   Object.assign(course, {
     published: req.body.published
   });

   save();
   res.json(course);
 });

 app.get('/api/courses/:cid/quizzes',(req,res)=>{const u=user(req);if(!access(u,req.params.cid))return fail(res,403,'Course access required');res.json(db.quizzes.filter((q:any)=>q.course===req.params.cid&&(owner(u,q.course)||q.published)).map((q:any)=>({...clean(q),lastAttempt:db.attempts[u._id+':'+q._id]||null})));});

 app.get('/api/courses/:cid/grades', (req, res) => {
   const u = user(req);
   const cid = req.params.cid;

   if (!access(u, cid)) {
     return fail(res, 403, 'Course access required');
   }

   const faculty = owner(u, cid);

   const quizzes = db.quizzes
     .filter((q: any) =>
       q.course === cid && (faculty || q.published)
     )
     .map((q: any) => ({
       _id: q._id,
       title: q.title,
       points: points(q),
       due: q.due,
       published: q.published
     }));

   const students = faculty
     ? db.users.filter((student: any) =>
         student.role === 'STUDENT' &&
         (db.enrollments[student._id] || []).includes(cid)
       )
     : [u];

   const rows = students.map((student: any) => ({
     _id: student._id,
     username: student.username,
     firstName: student.firstName,
     lastName: student.lastName,
     grades: quizzes.map((q: any) => {
       const attempt =
         db.attempts[student._id + ':' + q._id];

       return {
         quizId: q._id,
         score: attempt?.score ?? null,
         total: attempt?.total ?? q.points,
         count: attempt?.count ?? 0,
         date: attempt?.date ?? null
       };
     })
   }));

   res.json({ faculty, quizzes, students: rows });
 });

 app.post('/api/courses/:cid/quizzes',(req,res)=>{if(!owner(user(req),req.params.cid))return fail(res,403,'Faculty only');const q={...defaults,questions:[],_id:randomUUID(),course:req.params.cid};db.quizzes.push(q);save();res.status(201).json(q);});
 app.get('/api/quizzes/:qid',(req,res)=>{const q=db.quizzes.find((x:any)=>x._id===req.params.qid),u=user(req);if(!q||!access(u,q.course)||(!owner(u,q.course)&&!q.published))return fail(res,404,'Quiz not found');res.json({... (owner(u,q.course)?{...q,points:points(q)}:clean(q)),lastAttempt:db.attempts[u._id+':'+q._id]||null});});
 app.put('/api/quizzes/:qid',(req,res)=>{const q=db.quizzes.find((x:any)=>x._id===req.params.qid);if(!q||!owner(user(req),q.course))return fail(res,403,'Faculty only');for(const k of Object.keys(defaults))if(k in req.body)q[k]=req.body[k];save();res.json(q);});
 app.delete('/api/quizzes/:qid',(req,res)=>{const q=db.quizzes.find((x:any)=>x._id===req.params.qid);if(!q||!owner(user(req),q.course))return fail(res,403,'Faculty only');db.quizzes=db.quizzes.filter((x:any)=>x!==q);save();res.json({ok:true});});

 app.post('/api/quizzes/:qid/validate-access', (req, res) => {
   const q = db.quizzes.find(
     (x: any) => x._id === req.params.qid
   );

   const u = user(req);

   if (!q || !access(u, q.course)) {
     return fail(res, 403, 'Quiz access denied');
   }

   if (owner(u, q.course)) {
     return res.json({ valid: true });
   }

   const attempt = db.attempts[u._id + ':' + q._id];
   const limit = q.multipleAttempts
     ? Number(q.allowedAttempts)
     : 1;

   if (
     !q.published ||
     (q.available && Date.now() < Date.parse(q.available)) ||
     (q.until && Date.now() > Date.parse(q.until)) ||
     (attempt?.count || 0) >= limit
   ) {
     return fail(res, 403, 'Quiz unavailable or attempt limit reached');
   }

   if (q.accessCode && req.body.code !== q.accessCode) {
     return fail(res, 403, 'Incorrect access code. Please try again.');
   }

   res.json({ valid: true });
 });

 app.post('/api/quizzes/:qid/submit',(req,res)=>{const q=db.quizzes.find((x:any)=>x._id===req.params.qid),u=user(req);if(!q||!access(u,q.course))return fail(res,403,'No access');const preview=owner(u,q.course);const key=u._id+':'+q._id;const old=db.attempts[key];if(!preview&&(!q.published||(q.available&&Date.now()<Date.parse(q.available))||(q.until&&Date.now()>Date.parse(q.until))||(old?.count||0)>=(q.multipleAttempts?Number(q.allowedAttempts):1)||q.accessCode&&req.body.code!==q.accessCode))return fail(res,403,'Quiz unavailable or attempt limit reached');const answers=req.body.answers||{};const results=q.questions.map((x:any)=>{const answer=String(answers[x._id]??'');const correct=answer.trim()!==''&&x.correct.some((c:string)=>x.type==='Fill in the Blank'?c.trim().toLowerCase()===answer.trim().toLowerCase():c===answer);return {id:x._id,answer,correct,points:correct?Number(x.points):0};});const result={count:(old?.count||0)+1,date:new Date().toISOString(),score:results.reduce((s:number,x:any)=>s+x.points,0),total:points(q),results};if(!preview){db.attempts[key]=result;save();}res.json(result);});

 // Module publication and student visibility.
 app.get('/api/courses/:cid/modules', (req, res) => {
   const cid = req.params.cid;
   const u = user(req);

   if (!access(u, cid)) {
     return fail(res, 403, 'Course access required');
   }

   res.json(modules.filter(module =>
     module.course === cid &&
     (
       owner(u, cid) ||
       (module as { published?: boolean }).published !== false
     )
   ));
 });

 app.put('/api/courses/:cid/modules/publication', (req, res) => {
   const cid = req.params.cid;

   if (!owner(user(req), cid)) {
     return fail(res, 403, 'Faculty only');
   }

   if (typeof req.body.published !== 'boolean') {
     return fail(res, 400, 'Invalid publication status');
   }

   const courseModules = modules.filter(m => m.course === cid);

   courseModules.forEach(module => {
     Object.assign(module, {
       published: req.body.published
     });
   });

   save();
   res.json(courseModules);
 });

 app.use('/api',(req,res,next)=>{const u=user(req);const match=req.path.match(/^\/courses\/([^/]+)/);const mod=req.path.match(/^\/modules\/([^/]+)/);const cid=match?.[1]|| (mod?modules.find(m=>m._id===mod[1])?.course:undefined);if(cid&&!(req.method==='GET'?access(u,cid):owner(u,cid)))return fail(res,403,'Course permission denied');if(cid&&req.method!=='GET')res.on('finish',()=>{if(res.statusCode<400)save();});next();});
}
