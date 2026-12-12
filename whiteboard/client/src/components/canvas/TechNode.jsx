import { Group, Rect, Text, Circle, Ellipse, Line, Path } from 'react-konva';

export const TECH_NODE_PRESETS = {
  client: {
    techType: 'client',
    badge: 'CLIENT',
    label: 'Web / Mobile Client',
    subtitle: 'Browser, iOS, Android',
    accent: '#15AABF',
    width: 148,
    height: 106,
  },
  'api-gateway': {
    techType: 'api-gateway',
    badge: 'GATEWAY',
    label: 'Load Balancer',
    subtitle: 'Routing & Rate Limit',
    accent: '#7950F2',
    width: 148,
    height: 106,
  },
  server: {
    techType: 'server',
    badge: 'SERVER',
    label: 'App Server',
    subtitle: 'Node / Microservice',
    accent: '#2F9E44',
    width: 148,
    height: 106,
  },
  database: {
    techType: 'database',
    badge: 'DATABASE',
    label: 'Primary DB',
    subtitle: 'PostgreSQL / MongoDB',
    accent: '#F59F00',
    width: 144,
    height: 110,
  },
  cache: {
    techType: 'cache',
    badge: 'CACHE',
    label: 'Redis Cache',
    subtitle: 'In-Memory Store',
    accent: '#E05A47',
    width: 144,
    height: 106,
  },
  queue: {
    techType: 'queue',
    badge: 'QUEUE',
    label: 'Message Queue',
    subtitle: 'Kafka / RabbitMQ',
    accent: '#9C36B5',
    width: 152,
    height: 106,
  },
  cloud: {
    techType: 'cloud',
    badge: 'CLOUD',
    label: 'Cloud Service',
    subtitle: 'External API / SaaS',
    accent: '#15AABF',
    width: 148,
    height: 106,
  },
  auth: {
    techType: 'auth',
    badge: 'SECURITY',
    label: 'Auth / Firewall',
    subtitle: 'JWT, OAuth, WAF',
    accent: '#E05A47',
    width: 144,
    height: 110,
  },
};

function NodeSymbol({
  techType,
  baseWidth,
  accent,
  ink,
  surface,
  mutedSurface,
  isFlowPlaying,
  flowProgress,
}) {
  const cx = baseWidth / 2;
  const phase = flowProgress * Math.PI * 2;

  if (techType === 'database') {
    const rx = 32;
    const ry = 9;
    const topY = 14;
    const bodyH = 40;
    const activeTier = Math.floor(flowProgress * 3) % 3;

    return (
      <Group listening={false}>
        <Rect
          x={cx - rx}
          y={topY}
          width={rx * 2}
          height={bodyH}
          fill={surface}
          stroke={ink}
          strokeWidth={2.5}
        />
        <Ellipse
          x={cx}
          y={topY + bodyH}
          radiusX={rx}
          radiusY={ry}
          fill={surface}
          stroke={ink}
          strokeWidth={2.5}
        />
        {/* Sequential Disk I/O Tier Rings */}
        <Path
          data={`M ${cx - rx} ${topY + 13} Q ${cx} ${topY + 21} ${cx + rx} ${topY + 13}`}
          stroke={isFlowPlaying && activeTier === 0 ? accent : ink}
          strokeWidth={isFlowPlaying && activeTier === 0 ? 3.2 : 2}
        />
        <Path
          data={`M ${cx - rx} ${topY + 26} Q ${cx} ${topY + 34} ${cx + rx} ${topY + 26}`}
          stroke={isFlowPlaying && activeTier === 1 ? accent : ink}
          strokeWidth={isFlowPlaying && activeTier === 1 ? 3.2 : 2}
        />
        <Path
          data={`M ${cx - rx} ${topY + 39} Q ${cx} ${topY + 47} ${cx + rx} ${topY + 39}`}
          stroke={isFlowPlaying && activeTier === 2 ? accent : ink}
          strokeWidth={isFlowPlaying && activeTier === 2 ? 3.2 : 0}
        />
        <Ellipse
          x={cx}
          y={topY}
          radiusX={rx}
          radiusY={ry}
          fill={accent}
          fillOpacity={isFlowPlaying ? 0.38 : 0.25}
          stroke={ink}
          strokeWidth={2.5}
        />
        <Ellipse
          x={cx}
          y={topY}
          radiusX={rx - 11}
          radiusY={ry - 3.5}
          stroke={accent}
          strokeWidth={1.6}
        />
      </Group>
    );
  }

  if (techType === 'server') {
    const w = 74;
    const x = cx - w / 2;
    const activeBlade = Math.floor(flowProgress * 6) % 3;
    return (
      <Group listening={false}>
        <Rect
          x={x}
          y={6}
          width={w}
          height={56}
          fill={surface}
          stroke={isFlowPlaying ? accent : ink}
          strokeWidth={2.5}
          cornerRadius={6}
        />
        {[12, 28, 44].map((by, idx) => {
          const isLit = isFlowPlaying ? activeBlade === idx : idx === 0;
          return (
            <Group key={by}>
              <Rect
                x={x + 6}
                y={by}
                width={w - 12}
                height={12}
                fill={isLit ? accent : mutedSurface}
                fillOpacity={isLit ? 0.3 : 1}
                stroke={ink}
                strokeWidth={1.8}
                cornerRadius={3}
              />
              <Line
                points={[x + 12, by + 6, x + 38, by + 6]}
                stroke={isLit ? accent : ink}
                strokeWidth={1.8}
                lineCap="round"
              />
              <Circle
                x={x + w - 13}
                y={by + 6}
                radius={isLit && isFlowPlaying ? 3.2 : 2.3}
                fill={isLit ? accent : '#2F9E44'}
              />
            </Group>
          );
        })}
      </Group>
    );
  }

  if (techType === 'client') {
    const w = 82;
    const x = cx - w / 2;
    const barProgress = ((flowProgress * 1.5) % 1) * 32;
    return (
      <Group listening={false}>
        <Rect
          x={x}
          y={6}
          width={w}
          height={54}
          fill={surface}
          stroke={ink}
          strokeWidth={2.5}
          cornerRadius={7}
        />
        <Rect
          x={x}
          y={6}
          width={w}
          height={14}
          fill={accent}
          fillOpacity={0.25}
          stroke={ink}
          strokeWidth={2.2}
          cornerRadius={[7, 7, 0, 0]}
        />
        <Circle x={x + 10} y={13} radius={2.2} fill="#E05A47" />
        <Circle x={x + 18} y={13} radius={2.2} fill="#F59F00" />
        <Circle x={x + 26} y={13} radius={2.2} fill="#2F9E44" />
        <Rect
          x={x + 9}
          y={26}
          width={22}
          height={25}
          fill={mutedSurface}
          stroke={ink}
          strokeWidth={1.6}
          cornerRadius={3}
        />
        <Line points={[x + 38, 30, x + 70, 30]} stroke={accent} strokeWidth={2.4} lineCap="round" />
        <Line points={[x + 38, 39, x + 66, 39]} stroke={ink} strokeWidth={1.8} lineCap="round" />
        {/* Animated Loading / Activity Bar */}
        <Rect
          x={x + 38}
          y={46}
          width={32}
          height={5}
          fill={mutedSurface}
          stroke={ink}
          strokeWidth={1.2}
          cornerRadius={2.5}
        />
        {isFlowPlaying && (
          <Rect
            x={x + 38}
            y={46}
            width={Math.max(6, barProgress)}
            height={5}
            fill={accent}
            cornerRadius={2.5}
          />
        )}
      </Group>
    );
  }

  if (techType === 'cache') {
    const w = 72;
    const x = cx - w / 2;
    const rippleR = 14 + ((flowProgress * 2) % 1) * 18;
    const rippleOpacity = 1 - ((flowProgress * 2) % 1);
    const pulseScale = isFlowPlaying ? 1 + Math.sin(phase * 2) * 0.12 : 1;

    return (
      <Group listening={false}>
        <Rect
          x={x}
          y={9}
          width={w}
          height={48}
          fill={surface}
          stroke={ink}
          strokeWidth={2.5}
          cornerRadius={10}
        />
        <Rect
          x={x + 6}
          y={15}
          width={w - 12}
          height={36}
          fill={accent}
          fillOpacity={0.18}
          stroke={accent}
          strokeWidth={1.6}
          cornerRadius={6}
        />
        {isFlowPlaying && (
          <Circle
            x={cx}
            y={33}
            radius={rippleR}
            stroke={accent}
            strokeWidth={2}
            opacity={rippleOpacity * 0.75}
          />
        )}
        <Group x={cx} y={33} scaleX={pulseScale} scaleY={pulseScale}>
          <Path
            data="M 3 -14 L -8 2 L 0 2 L -3 16 L 9 -2 L 1 -2 Z"
            fill={accent}
            stroke={ink}
            strokeWidth={1.8}
            lineJoin="round"
          />
        </Group>
      </Group>
    );
  }

  if (techType === 'queue') {
    const w = 96;
    const x = cx - w / 2;
    const slideOffset = isFlowPlaying ? (flowProgress * 72) % 24 : 0;

    return (
      <Group listening={false}>
        <Rect
          x={x}
          y={16}
          width={w}
          height={34}
          fill={surface}
          stroke={ink}
          strokeWidth={2.5}
          cornerRadius={17}
        />
        {[0, 1, 2].map((i) => {
          const bx = x + 12 + ((i * 24 + slideOffset) % 68);
          return (
            <Rect
              key={i}
              x={bx}
              y={23}
              width={15}
              height={20}
              fill={accent}
              fillOpacity={0.3 + i * 0.22}
              stroke={ink}
              strokeWidth={1.8}
              cornerRadius={4}
            />
          );
        })}
      </Group>
    );
  }

  if (techType === 'cloud') {
    const bobY = isFlowPlaying ? Math.sin(phase) * 3.5 : 0;
    const waveOpacity = isFlowPlaying ? 0.35 + Math.abs(Math.sin(phase * 1.5)) * 0.65 : 0;

    return (
      <Group y={bobY} listening={false}>
        <Path
          data={`M ${cx - 30} 52 L ${cx + 28} 52 C ${cx + 42} 52, ${cx + 44} 34, ${cx + 31} 31 C ${cx + 33} 16, ${cx + 15} 10, ${cx + 4} 18 C ${cx - 4} 6, ${cx - 26} 10, ${cx - 28} 26 C ${cx - 42} 28, ${cx - 42} 52, ${cx - 30} 52 Z`}
          fill={surface}
          stroke={ink}
          strokeWidth={2.5}
          lineJoin="round"
        />
        <Path
          data={`M ${cx - 20} 43 L ${cx + 20} 43`}
          stroke={accent}
          strokeWidth={2.5}
          lineCap="round"
        />
        <Path
          data={`M ${cx - 12} 33 Q ${cx} 24 ${cx + 14} 32`}
          stroke={accent}
          strokeWidth={2}
          lineCap="round"
        />
        {/* Wireless Signal Arcs when Flow is playing */}
        {isFlowPlaying && (
          <>
            <Path
              data={`M ${cx - 10} 8 Q ${cx} 1 ${cx + 10} 8`}
              stroke={accent}
              strokeWidth={2}
              lineCap="round"
              opacity={waveOpacity}
            />
            <Path
              data={`M ${cx - 16} 3 Q ${cx} -6 ${cx + 16} 3`}
              stroke={accent}
              strokeWidth={1.8}
              lineCap="round"
              opacity={waveOpacity * 0.65}
            />
          </>
        )}
      </Group>
    );
  }

  if (techType === 'auth') {
    const scanY = 16 + ((Math.sin(phase) + 1) / 2) * 38;
    return (
      <Group listening={false}>
        <Path
          data={`M ${cx} 6 L ${cx + 27} 15 L ${cx + 24} 38 C ${cx + 21} 52, ${cx} 61, ${cx} 61 C ${cx} 61, ${cx - 21} 52, ${cx - 24} 38 L ${cx - 27} 15 Z`}
          fill={surface}
          stroke={ink}
          strokeWidth={2.5}
          lineJoin="round"
        />
        <Path
          data={`M ${cx} 12 L ${cx + 20} 19 L ${cx + 18} 36 C ${cx + 15} 46, ${cx} 53, ${cx} 53 C ${cx} 53, ${cx - 15} 46, ${cx - 18} 36 L ${cx - 20} 19 Z`}
          fill={accent}
          fillOpacity={0.22}
        />
        <Circle cx={cx} cy={31} r={5} fill={accent} stroke={ink} strokeWidth={1.8} />
        <Line points={[cx, 35, cx, 45]} stroke={ink} strokeWidth={2.8} lineCap="round" />
        {/* Security Scan Line */}
        {isFlowPlaying && (
          <Line
            points={[cx - 18, scanY, cx + 18, scanY]}
            stroke={accent}
            strokeWidth={2.5}
            shadowColor={accent}
            shadowBlur={8}
            lineCap="round"
          />
        )}
      </Group>
    );
  }

  // Default: api-gateway / Load Balancer
  const activeBranch = Math.floor(flowProgress * 6) % 3;
  return (
    <Group listening={false}>
      <Circle
        cx={cx - 18}
        cy={33}
        r={14}
        fill={accent}
        fillOpacity={0.25}
        stroke={ink}
        strokeWidth={2.5}
      />
      <Circle cx={cx - 18} cy={33} r={4.5} fill={accent} />
      {[16, 33, 50].map((targetY, idx) => {
        const isLit = isFlowPlaying ? activeBranch === idx : idx === 1;
        return (
          <Group key={targetY}>
            <Line
              points={[cx - 4, 33, cx + 26, targetY]}
              stroke={isLit ? accent : ink}
              strokeWidth={isLit ? 2.8 : 2}
              lineCap="round"
            />
            <Circle
              cx={cx + 28}
              cy={targetY}
              r={isLit && isFlowPlaying ? 5.5 : 4.5}
              fill={isLit ? accent : surface}
              stroke={ink}
              strokeWidth={2}
            />
          </Group>
        );
      })}
    </Group>
  );
}

export default function TechNode({
  element,
  isSelected,
  isDraggable,
  showPorts,
  theme = 'light',
  isFlowPlaying = false,
  flowProgress = 0,
  onSelect,
  onDragStart,
  onDragMove,
  onDragEnd,
  onDblClick,
  onTransformEnd,
}) {
  const preset = TECH_NODE_PRESETS[element.techType] || TECH_NODE_PRESETS.server;
  const baseW = preset.width;
  const baseH = preset.height;
  const width = element.width || baseW;
  const height = element.height || baseH;

  const uniformScale = Math.min(width / baseW, height / baseH);
  const offsetX = (width - baseW * uniformScale) / 2;
  const offsetY = (height - baseH * uniformScale) / 2;

  const accent = element.stroke || preset.accent;
  const isDark = theme === 'dark';
  const ink = isSelected ? '#7950F2' : isDark ? '#534D70' : '#1E1B2E';
  const surface = isDark ? '#1E1C29' : '#FFFFFF';
  const mutedSurface = isDark ? '#272436' : '#F3EFE6';

  return (
    <Group
      id={element.id}
      x={element.x}
      y={element.y}
      opacity={element.opacity ?? 1}
      draggable={isDraggable}
      onClick={(e) => onSelect(e, element)}
      onTap={(e) => onSelect(e, element)}
      onDblClick={(e) => onDblClick(e, element)}
      onDblTap={(e) => onDblClick(e, element)}
      onDragStart={(e) => onDragStart?.(e, element)}
      onDragMove={(e) => onDragMove(e, element)}
      onDragEnd={(e) => onDragEnd(e, element)}
      onTransformEnd={(e) => onTransformEnd(e, element)}
    >
      {/* Clean Borderless Bounding Hit Area */}
      <Rect
        width={width}
        height={height}
        fill="rgba(0,0,0,0.005)"
        stroke={isSelected ? '#7950F2' : 'transparent'}
        strokeWidth={isSelected ? 2 : 0}
        dash={isSelected ? [6, 4] : undefined}
        cornerRadius={14}
      />

      {/* Proportionally Scaled Architecture Symbol + Labels */}
      <Group x={offsetX} y={offsetY} scaleX={uniformScale} scaleY={uniformScale}>
        <NodeSymbol
          techType={element.techType}
          baseWidth={baseW}
          accent={accent}
          ink={ink}
          surface={surface}
          mutedSurface={mutedSurface}
          isFlowPlaying={isFlowPlaying}
          flowProgress={flowProgress}
        />

        <Text
          x={6}
          y={66}
          width={baseW - 12}
          align="center"
          text={element.label || preset.label}
          fontSize={13.5}
          fontStyle="bold"
          fontFamily="Fredoka, Patrick Hand, cursive"
          fill={isDark ? '#F1EFEA' : '#1E1B2E'}
          ellipsis={true}
          wrap="none"
          listening={false}
        />

        <Text
          x={6}
          y={84}
          width={baseW - 12}
          align="center"
          text={element.subtitle ?? preset.subtitle}
          fontSize={11}
          fontFamily="Patrick Hand, cursive"
          fill={isDark ? '#A5A1B8' : '#5A5470'}
          ellipsis={true}
          wrap="none"
          listening={false}
        />
      </Group>

      {/* Perimeter Connection Ports */}
      {(isSelected || showPorts) && (
        <>
          <Circle x={width / 2} y={0} radius={4.5} fill={accent} stroke={ink} strokeWidth={1.8} listening={false} />
          <Circle x={width} y={height / 2} radius={4.5} fill={accent} stroke={ink} strokeWidth={1.8} listening={false} />
          <Circle x={width / 2} y={height} radius={4.5} fill={accent} stroke={ink} strokeWidth={1.8} listening={false} />
          <Circle x={0} y={height / 2} radius={4.5} fill={accent} stroke={ink} strokeWidth={1.8} listening={false} />
        </>
      )}
    </Group>
  );
}
