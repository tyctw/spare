import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Calculator, MapPin, BookOpen, ArrowUpRight, Info } from 'lucide-react';
import { REGION_SCORING_DATA } from '../lib/regionScoringData';
import { REGIONS } from '../lib/regions';
import { withBasePath } from '../lib/routes';
import './disclaimer-modal.css';
import './region-scoring-modal.css';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  selectedRegion: string;
}

export default function RegionScoringModal({ isOpen, onClose, selectedRegion }: Props) {
  const region = REGIONS.find(r => r.id === selectedRegion);
  const regionName = region?.name || '未知區域';
  const scoringData = REGION_SCORING_DATA[selectedRegion];
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const titleId = React.useId();
  const rows = scoringData?.examDetail?.map(({ level, score }) => {
    const numbers = score.match(/\d+(?:\.\d+)?/g) || [];
    const pointsFirst = score.includes('點 (積分');
    return { level, credit: pointsFirst ? numbers[1] : numbers[0], points: numbers.length > 1 ? (pointsFirst ? numbers[0] : numbers[1]) : undefined };
  });
  const hasPoints = rows?.some(row => row.points !== undefined);

  React.useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key !== 'Tab') return;
      const elements = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button, a[href]') || []);
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus();
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="score-modal-overlay">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="score-modal-backdrop" onClick={onClose} aria-hidden="true" />
          <motion.div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId}
            onAnimationComplete={() => { if (isOpen && !dialogRef.current?.contains(document.activeElement)) closeRef.current?.focus(); }}
            initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }} transition={{ duration: 0.2 }} className="disclaimer-dialog score-modal">
            <header className="disclaimer-header score-modal-header">
              <div className="disclaimer-heading-row">
                <span className="disclaimer-icon"><Calculator size={23} aria-hidden="true" /></span>
                <div className="disclaimer-heading-copy">
                  <p className="disclaimer-kicker score-modal-eyebrow"><MapPin size={13} aria-hidden="true" />{regionName}・入學計分指南</p>
                  <h2 id={titleId}>超額比序計分方式</h2>
                </div>
                <button ref={closeRef} type="button" onClick={onClose} className="disclaimer-close" aria-label="關閉計分方式"><X size={20} aria-hidden="true" /></button>
              </div>
            </header>

            <div className="score-modal-body custom-scrollbar">
              {!scoringData ? (
                <div className="score-modal-empty"><Calculator size={36} aria-hidden="true" /><h3>此區計分資料整理中</h3><p>請先至所屬就學區的官方網站查閱招生簡章。</p></div>
              ) : (
                <>
                  <div className="score-modal-section-heading"><span className="score-modal-section-icon"><Calculator size={20} aria-hidden="true" /></span><div><h3>會考成績換算速覽</h3><p>依單科等級，查找對應{hasPoints ? '積分與積點' : '積分'}。</p></div><span className="score-modal-tag">{regionName}適用</span></div>
                  <div className="score-modal-grid">
                    {rows && <div className="score-modal-table-wrap"><table className="score-modal-table"><caption className="sr-only">{regionName}會考單科等級計分換算</caption><thead><tr><th scope="col">等級標示</th><th scope="col">換算積分 <small>分</small></th>{hasPoints && <th scope="col">比序積點 <small>點</small></th>}</tr></thead><tbody>{rows.map(row => <tr key={row.level}><th scope="row"><span className={`score-modal-grade score-modal-grade-${row.level.startsWith('A') || row.level.startsWith('精熟') ? 'a' : row.level.startsWith('B') || row.level.startsWith('基礎') ? 'b' : 'c'}`}>{row.level}</span></th><td>{row.credit}</td>{hasPoints && <td className="score-modal-points">{row.points ?? '—'}</td>}</tr>)}</tbody></table></div>}
                    <aside className="score-modal-notes">
                      <div className="score-modal-reading-note"><BookOpen size={20} aria-hidden="true" /><h4>怎麼看這張表？</h4><p>五科成績各自換算後加總；寫作測驗依各區規定採計。</p>{hasPoints && <p><strong>積分</strong>用於計分，<strong>積點</strong>用於進一步比序，請分別核對。</p>}</div>
                      {scoringData.note && <div className="score-modal-region-note"><h4><Info size={16} aria-hidden="true" />本區計分提醒</h4><p>{scoringData.note}</p></div>}
                    </aside>
                  </div>
                  <p className="score-modal-scope"><Info size={15} aria-hidden="true" /><span>本表為會考換算速覽。志願序、多元表現及完整比序，請查看完整規則；正式採計以當年度官方簡章為準。</span></p>
                </>
              )}
            </div>

            <footer className="score-modal-footer">
              {scoringData ? <><div><BookOpen size={18} aria-hidden="true" /><span>想了解其他採計項目？<small>志願序・多元表現・官方簡章</small></span></div><a href={withBasePath(`/scoring-rules/${selectedRegion}`)}>查看{regionName}完整規則<ArrowUpRight size={18} aria-hidden="true" /></a></> : <button type="button" onClick={onClose}>返回填寫成績</button>}
            </footer>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
