import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  DoorOpen,
  Gamepad2,
  LayoutGrid,
  Play,
  Search,
  Settings2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { audio } from "../engine/audio/audio";
import { useText } from "../i18n/index";
import { levels, levelUnlocked } from "../features/escape/registry";
import { MenuScene } from "../engine/scene/menu/MenuScene";
import {
  CaseSelection,
  ModeSelection,
} from "../features/detective/investigation/ModeScreens";
import type { DetectiveSave } from "../storage/detectiveSave";
import type { Save } from "../storage/escapeSave";
import type { Settings } from "../storage/settings";
import { Controls, SettingsPanel } from "../shared/ui/SettingsPanel";
import { SelectionCard } from "../shared/ui/SelectionCard";

export type MenuPage =
  | "home"
  | "levels"
  | "help"
  | "settings"
  | "modes"
  | "cases";

export function MenuLayout({
  page,
  launching,
  settings,
  save,
  detectiveSave,
  resumeTitle,
  onContinue,
  onPage,
  onNew,
  onPlay,
  onCase,
  onSettings,
  onReset,
  onCaseReset,
  canReset,
}: {
  page: MenuPage;
  launching: boolean;
  settings: Settings;
  save: Save;
  detectiveSave: DetectiveSave;
  resumeTitle?: string;
  onContinue: () => void;
  onCase: (id: string) => void;
  onCaseReset: () => void;
  onPage: (page: MenuPage) => void;
  onNew: () => void;
  onPlay: (level: number) => void;
  onSettings: (settings: Settings) => void;
  onReset: () => void;
  canReset: boolean;
}) {
  const t = useText();
  const heading = useRef<HTMLHeadingElement>(null);
  const home = page === "home";

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [page]);
  const title = {
    home: "Main Menu",
    levels: "Select Level",
    help: "How to Play",
    settings: "Settings",
    modes: "Mode Selection",
    cases: "Case Selection",
  }[page];
  const newGame = (
    <button
      type="button"
      key="new"
      className={"menu-action" + (resumeTitle ? "" : " menu-primary")}
      onClick={onNew}
    >
      <Play size={19} />
      {t("New Game")}
      <ChevronRight size={17} />
    </button>
  );
  const continueGame = (
    <button
      type="button"
      key="continue"
      className={"menu-action" + (resumeTitle ? " menu-primary" : "")}
      data-silent
      disabled={!resumeTitle}
      onClick={onContinue}
    >
      <DoorOpen size={18} />
      <span>
        {t("Continue")}
        <small>{resumeTitle ? t(resumeTitle) : t("No saved game")}</small>
      </span>
      <ChevronRight size={17} />
    </button>
  );
  return (
    <main
      className={"cinema cinema-" + page}
      data-launching={launching ? "true" : undefined}
      aria-busy={launching || undefined}
      inert={launching}
    >
      {(launching || (page !== "modes" && page !== "cases")) && (
        <MenuScene quality={settings.quality} launching={launching} />
      )}
      <div className="cinema-shade" />
      <header className="cinema-top">
        {home ? (
          <span className="cinema-mark">
            <DoorOpen size={21} />
          </span>
        ) : (
          <button
            type="button"
            className="menu-back"
            onClick={() => onPage("home")}
          >
            <ArrowLeft size={17} />
            {t("Back to Main Menu")}
          </button>
        )}
        <button
          type="button"
          className="menu-sound"
          data-silent
          aria-label={t(settings.muted ? "Unmute" : "Mute")}
          aria-pressed={settings.muted}
          onClick={() => onSettings({ ...settings, muted: !settings.muted })}
        >
          {settings.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </header>

      {home ? (
        <section className="menu-hero screen-entry" key="home">
          <p className="menu-kicker">
            <span />
            {t("A 3D escape-room game")}
          </p>
          <h1 ref={heading} tabIndex={-1} lang="en" aria-label="ROOM ZERO">
            <span>ROOM</span>
            <span>ZERO</span>
          </h1>
          <p className="menu-intro">
            {t("Search the rooms. Follow the clues. Find your way out.")}
          </p>
          <nav className="menu-nav" aria-label={t("Main Menu")}>
            {resumeTitle ? [continueGame, newGame] : [newGame, continueGame]}
            <button
              type="button"
              className="menu-action"
              onClick={() => onPage("levels")}
            >
              <LayoutGrid size={18} />
              {t("Select Level")}
              <ChevronRight size={17} />
            </button>
            <button
              type="button"
              className="menu-action"
              onClick={() => onPage("modes")}
            >
              <Gamepad2 size={18} />
              {t("Game Modes")}
              <ChevronRight size={17} />
            </button>
            <div className="menu-nav-minor">
              <button
                type="button"
                className="menu-action"
                onClick={() => onPage("help")}
              >
                <BookOpen size={17} />
                {t("How to Play")}
              </button>
              <button
                type="button"
                className="menu-action"
                onClick={() => onPage("settings")}
              >
                <Settings2 size={18} />
                {t("Settings")}
              </button>
            </div>
          </nav>
        </section>
      ) : (
        <section
          className={"menu-page screen-entry menu-page-" + page}
          key={page}
        >
          {page === "levels" || page === "cases" ? (
            <div className="menu-page-title-row">
              <h1 ref={heading} tabIndex={-1}>
                {t(title)}
              </h1>
              <button
                type="button"
                className="menu-back"
                onClick={() => onPage(page === "levels" ? "cases" : "levels")}
              >
                {page === "levels" ? (
                  <Search size={17} />
                ) : (
                  <DoorOpen size={17} />
                )}
                {t(page === "levels" ? "Detective Mode" : "Escape Room")}
                <ChevronRight size={17} />
              </button>
            </div>
          ) : (
            <h1 ref={heading} tabIndex={-1}>
              {t(title)}
            </h1>
          )}
          {page === "levels" && (
            <div className="room-cards">
              {levels.map((entry) => {
                const { level } = entry;
                const done = save.completed.includes(level.number);
                const locked = !levelUnlocked(entry, save.completed);
                const started = save.attempts[level.number];
                return (
                  <SelectionCard
                    key={level.number}
                    title={t(level.name)}
                    label={t("Level {level}", {
                      level: String(level.number).padStart(2, "0"),
                    })}
                    detail={t(entry.difficulty)}
                    preview={
                      <img
                        src={
                          import.meta.env.BASE_URL + "rooms/" + entry.preview
                        }
                        alt=""
                        width="820"
                        height="460"
                      />
                    }
                    status={t(
                      locked
                        ? "Locked"
                        : done
                          ? "Completed"
                          : started
                            ? "In progress"
                            : "Available",
                    )}
                    action={t(
                      locked
                        ? "Complete Level {level} to unlock"
                        : started
                          ? "Resume Level {level}"
                          : "Play Level {level}",
                      {
                        level: locked ? (entry.unlockAfter ?? 1) : level.number,
                      },
                    )}
                    locked={locked}
                    completed={done}
                    silent={Boolean(started)}
                    onPlay={() => onPlay(level.number)}
                  />
                );
              })}
            </div>
          )}
          {page === "modes" && (
            <ModeSelection
              quality={settings.quality}
              onEscape={() => onPage("levels")}
              onDetective={() => onPage("cases")}
            />
          )}
          {page === "cases" && !launching && (
            <CaseSelection
              quality={settings.quality}
              save={detectiveSave}
              onPlay={onCase}
              onReset={onCaseReset}
            />
          )}
          {page === "settings" && (
            <SettingsPanel
              settings={settings}
              onChange={onSettings}
              onReset={onReset}
              canReset={canReset}
            />
          )}
          {page === "help" && <Controls />}
        </section>
      )}

      {home && (
        <footer className="cinema-footer">
          <div>
            <span className="footer-progress">
              <i
                style={{
                  width: (100 * save.completed.length) / levels.length + "%",
                }}
              />
            </span>
            {save.completed.length} / {levels.length} {t("Rooms completed")}
          </div>
          <span>{t("The Corridor of Doors")}</span>
        </footer>
      )}
    </main>
  );
}
