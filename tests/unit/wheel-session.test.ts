import { describe, expect, it } from 'vitest';
import type { ContentSelection, GameAvailability, GameCard, WheelCategoryDefinition } from '../../src/domain/content/types';
import { createGameSession, spinWheelSession, startGameSession, syncGameSessionTime } from '../../src/domain/game-engine/game-session';
const selection: ContentSelection = {mode:'general',players:'two',device:'mobile'};
const cards: GameCard[] = Array.from({length:8},(_,i)=>({
 cardId:`WHEEL-${i+1}`,gameId:'RANDOM-WHEEL',gameType:'ภารกิจ',relationships:['เพื่อนซี้','คู่รัก'],intensityLevel:1,minPlayers:2,maxPlayers:2,
 isSecret:false,requiresPhoneHandoff:false,mobileText:`คำสั่ง ${i+1}`,tvText:`คำสั่งทีวี ${i+1}`,prompt:`รายละเอียด ${i+1}`,
 hasTimer:false,timerSeconds:null,skip:'ข้ามได้ทันที',penaltyText:'อีกฝ่ายได้หมุนต่อ',
}));
const wheelCategories: WheelCategoryDefinition[]=cards.map((card,i)=>({gameId:'RANDOM-WHEEL',categoryId:`CAT-${i+1}`,label:`หมวด ${i+1}`,cardIds:[card.cardId]}));
const availability: GameAvailability={game:{gameId:'RANDOM-WHEEL',name:'วงล้อสุ่ม',description:'Wheel test',gameType:'ภารกิจ',mechanic:'wheel',minPlayableCards:8},cards,wheelCategories,playableCardCount:8,minPlayableCards:8,isPlayable:true};
describe('Random Wheel Session',()=>{
 it('หมุน 5 วินาที หน่วง 500 ms แล้วค่อยเปิดการ์ด',()=>{
  let s=startGameSession(createGameSession(availability,selection),1000);
  expect(s.phase).toBe('wheel-ready');s=spinWheelSession(s,()=>0,2000);
  expect(s.phase).toBe('wheel-spinning');expect(s.deadlineAt).toBe(7000);
  s=syncGameSessionTime(s,7000);expect(s.phase).toBe('wheel-result-delay');expect(s.deadlineAt).toBe(7500);
  s=syncGameSessionTime(s,7500);expect(s.phase).toBe('wheel-result');expect(s.currentCard?.cardId).toBe('WHEEL-1');
  expect(s.wheelSelectedCategory?.categoryId).toBe('CAT-1');expect(s.cardsPlayed).toBe(1);
 });
 it('สุ่มแบบใส่คืนและให้ผลลัพธ์เดิมซ้ำได้',()=>{
  let s=startGameSession(createGameSession(availability,selection),1000);const first=()=>0;
  s=spinWheelSession(s,first,2000);s=syncGameSessionTime(s,7000);s=syncGameSessionTime(s,7500);const firstId=s.currentCard?.cardId;
  s=spinWheelSession(s,first,8000);s=syncGameSessionTime(s,13000);s=syncGameSessionTime(s,13500);
  expect(s.currentCard?.cardId).toBe(firstId);expect(s.cardsPlayed).toBe(2);
 });
});
