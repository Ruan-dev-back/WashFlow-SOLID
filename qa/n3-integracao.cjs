const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
process.env.DB_DIALECT = 'sqlite';
process.env.DB_STORAGE = ':memory:';
process.env.JWT_SECRET = 'qa-local-only-not-production';
const root = process.cwd();
const app = require(path.join(root,'backend/src/app.js'));
const { sequelize, Cliente, Veiculo, Atendimento, Servico } = require(path.join(root,'backend/src/models'));
const { executarSeed } = require(path.join(root,'backend/src/config/seed'));
let token, server, url, ids;
async function req(method, route, data) {
  const res = await fetch(url + route, {method, headers:{'Content-Type':'application/json', ...(token?{Authorization:'Bearer '+token}:{})}, ...(data===undefined?{}:{body:JSON.stringify(data)})});
  return {status:res.status, body:await res.json()};
}
function check(r,status){assert.equal(r.status,status,JSON.stringify(r));return r.body.dados;}
const base = () => ({placa:'abc-1234',modelo:'208',cor:'Branco',nomeCliente:'Cliente Teste',telefone:'47999990001',servicoId:ids[30]});
const add = async (d={})=>check(await req('POST','/atendimentos',{...base(),...d}),201);
const queue=async()=>check(await req('GET','/fila'),200);
const counts=async()=>[await Cliente.count(),await Veiculo.count(),await Atendimento.count()];
const wait=async()=> (await queue()).map(x=>x.tempoEsperaEstimadoMinutos);
const advance=async id=>check(await req('PATCH','/atendimentos/'+id+'/status'),200);
const age=async(id,min)=>Atendimento.update({horaInicio:new Date(Date.now()-min*60000)},{where:{id}});
const cases=[
['CT-01',async()=>{const a=await add();assert.equal(a.status,'AGUARDANDO');assert.equal(a.veiculo.placa,'ABC1234');assert.deepEqual(await counts(),[1,1,1]);return 'HTTP 201; AGUARDANDO; ABC1234; contagens 1/1/1';}],
['CT-02',async()=>{await add();check(await req('POST','/atendimentos',base()),409);assert.deepEqual(await counts(),[1,1,1]);return 'HTTP 409; contagens 1/1/1';}],
['CT-03',async()=>{check(await req('POST','/atendimentos',{...base(),servicoId:-1}),400);assert.deepEqual(await counts(),[0,0,0]);return 'HTTP 400 na validacao; nenhum registro';}],
['CT-04',async()=>{await add();check(await req('POST','/atendimentos',{...base(),telefone:'47999990002',nomeCliente:'Outro Teste'}),409);const c=await counts();assert.deepEqual(c,[1,1,1],'HTTP 409; contagens observadas '+c.join('/'));return 'HTTP 409; sem efeitos colaterais';}],
['CT-05',async()=>{await add();await new Promise(r=>setTimeout(r,10));await add({placa:'DEF1234',servicoId:ids[60]});await new Promise(r=>setTimeout(r,10));await add({placa:'GHI1234',servicoId:ids[120]});const q=await queue();assert.deepEqual(q.map(a=>a.placa),['ABC1234','DEF1234','GHI1234']);assert.deepEqual(q.map(a=>a.posicao),[1,2,3]);assert.deepEqual(q.map(a=>a.tempoEsperaEstimadoMinutos),[30,90,210]);return 'HTTP 200; ordem ABC/DEF/GHI; 30/90/210 min';}],
['CT-06',async()=>{assert.deepEqual(await queue(),[]);return 'HTTP 200; fila vazia';}],
['CT-07',async()=>{const a=await add();await advance(a.id);await age(a.id,45);await add({placa:'DEF1234',servicoId:ids[60]});assert.deepEqual(await wait(),[0,60]);return 'HTTP 200; 0/60 min';}],
['CT-08',async()=>{const a=await add();for(const s of ['EM_LAVAGEM','SECAGEM','FINALIZADO'])assert.equal((await advance(a.id)).status,s);const p=await Atendimento.findByPk(a.id);assert.ok(p.horaInicio&&p.horaFim);assert.deepEqual(await queue(),[]);return '3 respostas HTTP 200; status e horarios persistidos; fila vazia';}],
['CT-09',async()=>{check(await req('PATCH','/atendimentos/9999/status'),404);assert.equal(await Atendimento.count(),0);return 'HTTP 404; nenhum atendimento';}],
['CT-10',async()=>{const a=await add();await advance(a.id);await age(a.id,30);assert.deepEqual(await wait(),[0]);return 'HTTP 200; 0 min no limite';}],
['CT-11',async()=>{const a=await add();for(let i=0;i<3;i++)await advance(a.id);const before=(await Atendimento.findByPk(a.id)).toJSON();check(await req('PATCH','/atendimentos/'+a.id+'/status'),409);const after=(await Atendimento.findByPk(a.id)).toJSON();assert.deepEqual(after,before);return 'HTTP 409; registro FINALIZADO inalterado';}],
['CT-12',async()=>{check(await req('POST','/atendimentos',{...base(),modelo:''}),400);assert.deepEqual(await counts(),[0,0,0]);return 'HTTP 400; modelo vazio rejeitado';}],
['CT-13',async()=>{check(await req('POST','/atendimentos',{...base(),servicoId:'texto'}),400);assert.deepEqual(await counts(),[0,0,0]);return 'HTTP 400; texto em campo numerico rejeitado';}]
];
(async()=>{const results=[];try{
await sequelize.authenticate();await sequelize.sync({force:true});await executarSeed();server=app.listen(0,'127.0.0.1');await once(server,'listening');url='http://127.0.0.1:'+server.address().port+'/api';
const auth=check(await req('POST','/auth/login',{login:'recepcao',senha:'recepcao123'}),200);token=auth.token;
ids=Object.fromEntries((await Servico.findAll()).map(s=>[s.duracaoEstimadaMinutos,s.id]));
for(const [id,fn] of cases){await Atendimento.destroy({where:{}});await Veiculo.destroy({where:{}});await Cliente.destroy({where:{}});try{const obs=await fn();results.push({id,passou:true,observacao:obs});}catch(e){results.push({id,passou:false,observacao:e.message});}}
const report={data:new Date().toISOString(),ambiente:'Express HTTP + Sequelize + SQLite em memoria; sem mocks',resultados:results,aprovados:results.filter(r=>r.passou).length,total:results.length};fs.writeFileSync('resultado-qa-n3.json',JSON.stringify(report,null,2));for(const r of results) console.log(r.id+' '+(r.passou?'PASSOU':'FALHOU')+' | '+r.observacao);console.log('TOTAL '+report.aprovados+'/'+report.total);
}catch(e){console.error(e);process.exitCode=1;}finally{if(server)await new Promise(r=>server.close(r));await sequelize.close();}})();