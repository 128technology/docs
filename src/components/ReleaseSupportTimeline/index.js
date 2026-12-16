import React, {useEffect, useMemo, useState} from 'react';
import Link from '@docusaurus/Link';
import releaseStreams from '../../../docs/about_releases_table';
import styles from './styles.module.css';

function parseDate(dateString) {
  return new Date(`${dateString}T00:00:00Z`);
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parseDate(dateString));
}

function addMonths(date, months) {
  const targetMonth = date.getUTCMonth() + months;
  const targetYear = date.getUTCFullYear() + Math.floor(targetMonth / 12);
  const month = ((targetMonth % 12) + 12) % 12;
  const lastDayOfMonth = new Date(
    Date.UTC(targetYear, month + 1, 0),
  ).getUTCDate();
  return new Date(
    Date.UTC(targetYear, month, Math.min(date.getUTCDate(), lastDayOfMonth)),
  );
}

function tableLink(docId, anchor, label) {
  return <Link to={`/docs/${docId}#${anchor}`}>{label}</Link>;
}

function ReleaseTable({releases, generalAvailability = false}) {
  if (generalAvailability) {
    return (
      <div className={styles.tableScroller}>
        <table className={styles.releaseTable}>
          <thead>
            <tr>
              <th>Version</th>
              <th>Initial GA Version</th>
              <th>First Release Shipping Date</th>
              <th>Latest GA Version</th>
              <th>Support Lifetime</th>
              <th>End of Engineering support</th>
              <th>End of Support</th>
            </tr>
          </thead>
          <tbody>
            {releases.map((release) => (
              <tr key={release.stream}>
                <td>Release {release.stream}</td>
                <td>
                  {tableLink(
                    release.initialDoc,
                    release.initialAnchor,
                    release.initialVersion,
                  )}
                </td>
                <td>{formatDate(release.r1)}</td>
                <td>
                  {tableLink(
                    release.latestDoc,
                    release.latestAnchor,
                    release.latestVersion,
                  )}
                </td>
                <td>{release.lifetime}</td>
                <td>{formatDate(release.eoe)}</td>
                <td>{formatDate(release.eos)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className={styles.tableScroller}>
      <table className={styles.releaseTable}>
        <thead>
          <tr>
            <th>Version</th>
            <th>Release</th>
            <th>End of Engineering support</th>
            <th>End of Support</th>
          </tr>
        </thead>
        <tbody>
          {releases.map((release) => (
            <tr key={release.stream}>
              <td>Release {release.stream}</td>
              <td>{formatDate(release.r1)}</td>
              <td>{formatDate(release.eoe)}</td>
              <td>{formatDate(release.eos)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function GeneralAvailabilityTable() {
  return (
    <ReleaseTable
      releases={releaseStreams.filter((release) => release.section === 'ga')}
      generalAvailability
    />
  );
}

export function OutOfSupportTable() {
  return (
    <ReleaseTable
      releases={releaseStreams.filter(
        (release) => release.section === 'outOfSupport',
      )}
    />
  );
}

export function ReleaseSupportTimeline() {
  const [today, setToday] = useState(null);
  const todayKey = today
    ? [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, '0'),
        String(today.getDate()).padStart(2, '0'),
      ].join('-')
    : null;

  // Until the browser supplies today's date, fall back to the published GA list
  // so server-rendered HTML matches the first client render.
  const activeReleases = useMemo(
    () =>
      todayKey
        ? releaseStreams.filter((release) => release.eos >= todayKey)
        : releaseStreams.filter((release) => release.section === 'ga'),
    [todayKey],
  );

  const calendar = useMemo(() => {
    const visible = activeReleases.length > 0 ? activeReleases : releaseStreams;
    const earliest = Math.min(
      ...visible.map((release) => parseDate(release.r1).getTime()),
    );
    const latest = Math.max(
      ...visible.map((release) => parseDate(release.eos).getTime()),
    );

    return {
      start: addMonths(new Date(earliest), -6),
      end: addMonths(new Date(latest), 6),
    };
  }, [activeReleases]);

  const calendarDuration = calendar.end - calendar.start;
  const datePosition = (dateString) =>
    ((parseDate(dateString) - calendar.start) / calendarDuration) * 100;
  const todayPosition = today
    ? ((today - calendar.start) / calendarDuration) * 100
    : -1;
  const showToday = todayPosition >= 0 && todayPosition <= 100;
  const yearMarkers = [];

  for (
    let year = calendar.start.getUTCFullYear();
    year <= calendar.end.getUTCFullYear();
    year += 1
  ) {
    const yearStart = Date.UTC(year, 0, 1);
    if (
      yearStart >= calendar.start.getTime() &&
      yearStart <= calendar.end.getTime()
    ) {
      yearMarkers.push({
        label: year,
        position:
          ((yearStart - calendar.start.getTime()) / calendarDuration) * 100,
      });
    }
  }

  useEffect(() => {
    const updateToday = () => setToday(new Date());
    updateToday();
    const timer = window.setInterval(updateToday, 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  const renderYearMarkers = () =>
    yearMarkers.map((marker) => (
      <span
        aria-hidden="true"
        className={styles.yearMarker}
        key={marker.label}
        style={{left: `${marker.position}%`}}
      />
    ));

  return (
    <section className={styles.timeline} aria-label="Release support timeline">
      <div className={styles.legend} aria-label="Timeline legend">
        <span>
          <span className={styles.engineeringSwatch} aria-hidden="true" />
          Engineering support
        </span>
        <span>
          <span className={styles.supportSwatch} aria-hidden="true" />
          Support only
        </span>
      </div>

      <div className={styles.calendar}>
        <div className={styles.releaseColumn}>
          <div className={styles.axisLabel}>Release</div>
          {activeReleases.map((release) => (
            <div className={styles.releaseLabel} key={release.stream}>
              <strong>{release.stream}</strong>
              {release.lifetime && <span>{release.lifetime}</span>}
            </div>
          ))}
        </div>

        <div className={styles.calendarColumn}>
          <div
            aria-label="Calendar timeline"
            className={styles.timelineViewport}
            role="region"
          >
            <div className={styles.timelineCanvas}>
              {showToday && (
                <span
                  aria-hidden="true"
                  className={styles.todayLine}
                  style={{left: `${todayPosition}%`}}
                />
              )}
              <div className={styles.axis}>
                {renderYearMarkers()}
                {yearMarkers.map((marker) => (
                  <span
                    className={styles.yearLabel}
                    key={marker.label}
                    style={{
                      left: `clamp(1.2rem, ${marker.position}%, calc(100% - 1.2rem))`,
                    }}
                  >
                    {marker.label}
                  </span>
                ))}
              </div>

              {activeReleases.map((release) => {
                const start = datePosition(release.r1);
                const engineeringEnd = datePosition(release.eoe);
                const supportEnd = datePosition(release.eos);
                const description = `Release ${release.stream}: engineering support from ${formatDate(release.r1)} to ${formatDate(release.eoe)}, then support only until ${formatDate(release.eos)}.`;

                return (
                  <div
                    aria-label={description}
                    className={styles.trackRow}
                    key={release.stream}
                    role="img"
                  >
                    {renderYearMarkers()}
                    <span
                      aria-hidden="true"
                      className={styles.engineeringBar}
                      style={{
                        left: `${start}%`,
                        width: `${Math.max(0, engineeringEnd - start)}%`,
                      }}
                    />
                    <span
                      aria-hidden="true"
                      className={styles.supportBar}
                      style={{
                        left: `${engineeringEnd}%`,
                        width: `${Math.max(0, supportEnd - engineeringEnd)}%`,
                      }}
                    />
                  </div>
                );
              })}
              <div className={styles.timelineFooter}>
                {showToday && (
                  <span
                    className={styles.todayLabel}
                    style={{
                      left: `clamp(1.2rem, ${todayPosition}%, calc(100% - 1.2rem))`,
                    }}
                  >
                    Today
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className={styles.timelineNote}>
        Shows release streams that have not reached End of Support. Streams drop
        off the timeline automatically after their EoS date.
      </p>
    </section>
  );
}
