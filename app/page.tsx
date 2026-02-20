'use client'

import React, { useState, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  FiCopy,
  FiDownload,
  FiEdit3,
  FiImage,
  FiRefreshCw,
  FiChevronDown,
  FiChevronUp,
  FiCheck,
  FiSend,
  FiEye,
  FiAlertCircle,
  FiHash,
  FiZap,
  FiUser,
  FiTarget,
  FiFileText
} from 'react-icons/fi'

// ─── Agent IDs ───────────────────────────────────────────────────────────────
const CONTENT_WRITER_AGENT_ID = '6997c70c4411aad1ee5d124c'
const IMAGE_CREATOR_AGENT_ID = '6997c70c6d697c9f3c2dabf5'

// ─── Types ───────────────────────────────────────────────────────────────────
interface ContentWriterResult {
  hook?: string
  body?: string
  cta?: string
  hashtags?: string[]
  full_post?: string
  character_count?: number
  engagement_tips?: string[]
}

interface ImageCreatorResult {
  image_description?: string
  style?: string
  suggested_alt_text?: string
}

// ─── Tone Options ────────────────────────────────────────────────────────────
const TONE_OPTIONS = ['Professional', 'Casual', 'Thought Leadership', 'Storytelling'] as const

// ─── Sample Data ─────────────────────────────────────────────────────────────
const SAMPLE_POST: ContentWriterResult = {
  hook: 'Stop scrolling. If you\'re a founder who\'s been grinding for 2+ years without a break, this post is for you.',
  body: 'I burned out in 2023. Not the "I need a vacation" kind -- the "I can\'t open my laptop without my chest tightening" kind.\n\nHere\'s what nobody tells you about building a startup:\n\n1. Your identity becomes your company\n2. Every weekend feels like a Monday\n3. You forget what you liked before you started\n\nI took 3 weeks off. No Slack. No email. No "just checking in."\n\nWhat I learned:\n- The company survived without me (humbling)\n- My best ideas came after rest, not during grind\n- Sustainable pace beats heroic sprints every time',
  cta: 'If you\'re feeling this, take one day off this week. Just one. Your startup will survive. I promise.\n\nWhat\'s your experience with founder burnout? Drop it below.',
  hashtags: ['#FounderLife', '#StartupCulture', '#MentalHealth', '#Leadership', '#Entrepreneurship'],
  full_post: 'Stop scrolling. If you\'re a founder who\'s been grinding for 2+ years without a break, this post is for you.\n\nI burned out in 2023. Not the "I need a vacation" kind -- the "I can\'t open my laptop without my chest tightening" kind.\n\nHere\'s what nobody tells you about building a startup:\n\n1. Your identity becomes your company\n2. Every weekend feels like a Monday\n3. You forget what you liked before you started\n\nI took 3 weeks off. No Slack. No email. No "just checking in."\n\nWhat I learned:\n- The company survived without me (humbling)\n- My best ideas came after rest, not during grind\n- Sustainable pace beats heroic sprints every time\n\nIf you\'re feeling this, take one day off this week. Just one. Your startup will survive. I promise.\n\nWhat\'s your experience with founder burnout? Drop it below.\n\n#FounderLife #StartupCulture #MentalHealth #Leadership #Entrepreneurship',
  character_count: 892,
  engagement_tips: [
    'Post between 8-10 AM on Tuesday or Wednesday for maximum visibility',
    'Respond to every comment within the first 2 hours to boost engagement',
    'Personal stories generate 3x more engagement than generic advice',
    'Use line breaks generously -- dense paragraphs get skipped on mobile',
    'End with a specific question to encourage comments'
  ]
}

const SAMPLE_IMAGE_RESPONSE: ImageCreatorResult = {
  image_description: 'A minimalist illustration of a person sitting on a mountain peak at sunrise, laptop closed beside them, gazing at the horizon. Warm orange and purple gradient sky. Clean, modern vector style.',
  style: 'Modern minimalist illustration with warm gradient tones',
  suggested_alt_text: 'Illustration of an entrepreneur taking a break on a mountain at sunrise, with a closed laptop beside them, representing work-life balance and recovery from burnout.'
}

// ─── Markdown Renderer ──────────────────────────────────────────────────────
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm leading-relaxed">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm leading-relaxed">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-2" />
        return (
          <p key={i} className="text-sm leading-relaxed">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ─── Error Boundary ──────────────────────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Post Content Display ────────────────────────────────────────────────────
function PostContentDisplay({
  post,
  editedPost,
  onEditedPostChange,
  isEditing,
  onToggleEdit
}: {
  post: ContentWriterResult
  editedPost: string
  onEditedPostChange: (val: string) => void
  isEditing: boolean
  onToggleEdit: () => void
}) {
  return (
    <div className="space-y-4">
      {isEditing ? (
        <Textarea
          value={editedPost}
          onChange={(e) => onEditedPostChange(e.target.value)}
          className="min-h-[280px] font-sans text-sm leading-relaxed bg-background border border-border resize-y"
        />
      ) : (
        <div className="bg-background border border-border p-6">
          <div className="whitespace-pre-wrap text-sm leading-relaxed font-sans text-foreground">
            {editedPost || post?.full_post || ''}
          </div>
        </div>
      )}
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={onToggleEdit} className="gap-2">
          <FiEdit3 className="w-3.5 h-3.5" />
          {isEditing ? 'Preview' : 'Edit'}
        </Button>
      </div>
    </div>
  )
}

// ─── Engagement Tips Section ─────────────────────────────────────────────────
function EngagementTips({ tips }: { tips: string[] }) {
  const [open, setOpen] = useState(false)
  const safeTips = Array.isArray(tips) ? tips : []

  if (safeTips.length === 0) return null

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="w-full justify-between gap-2 text-muted-foreground hover:text-foreground">
          <span className="flex items-center gap-2">
            <FiZap className="w-3.5 h-3.5" />
            Engagement Tips ({safeTips.length})
          </span>
          {open ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mt-3 space-y-2 pl-2 border-l-2 border-border">
          {safeTips.map((tip, idx) => (
            <p key={idx} className="text-xs leading-relaxed text-muted-foreground pl-3">
              {tip}
            </p>
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

// ─── LinkedIn Preview Mock ───────────────────────────────────────────────────
function LinkedInPreview({
  postText,
  imageUrl,
  imageAlt
}: {
  postText: string
  imageUrl: string | null
  imageAlt: string
}) {
  return (
    <Card className="border border-border shadow-none bg-card">
      <CardContent className="p-5">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-12 h-12 bg-muted flex items-center justify-center flex-shrink-0">
            <FiUser className="w-6 h-6 text-muted-foreground" />
          </div>
          <div>
            <p className="font-semibold text-sm text-foreground">Your Name</p>
            <p className="text-xs text-muted-foreground">Your headline | 1st</p>
            <p className="text-xs text-muted-foreground">Just now</p>
          </div>
        </div>
        <div className="whitespace-pre-wrap text-sm leading-relaxed text-foreground mb-4">
          {postText}
        </div>
        {imageUrl && (
          <div className="border border-border overflow-hidden mb-4">
            <img
              src={imageUrl}
              alt={imageAlt}
              className="w-full h-auto object-cover"
            />
          </div>
        )}
        <Separator className="mb-3" />
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Like</span>
          <span>Comment</span>
          <span>Repost</span>
          <span>Send</span>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Agent Status Card ───────────────────────────────────────────────────────
function AgentStatusCard({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    {
      id: CONTENT_WRITER_AGENT_ID,
      name: 'LinkedIn Content Writer',
      purpose: 'Generates structured post content with hooks, CTAs, and hashtags'
    },
    {
      id: IMAGE_CREATOR_AGENT_ID,
      name: 'Post Image Creator',
      purpose: 'Creates professional visuals to accompany LinkedIn posts'
    }
  ]

  return (
    <Card className="border border-border shadow-none bg-card">
      <CardHeader className="py-3 px-4">
        <CardTitle className="text-xs font-sans uppercase tracking-widest text-muted-foreground">AI Agents</CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-3 pt-0 space-y-2">
        {agents.map((agent) => (
          <div key={agent.id} className="flex items-center gap-2">
            <div className={`w-2 h-2 flex-shrink-0 ${activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
            <div className="min-w-0">
              <p className="text-xs font-medium text-foreground truncate">{agent.name}</p>
              <p className="text-xs text-muted-foreground truncate">{agent.purpose}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function Page() {
  // Input state
  const [topic, setTopic] = useState('')
  const [tone, setTone] = useState<string>('Professional')
  const [audience, setAudience] = useState('')
  const [keyPoints, setKeyPoints] = useState('')

  // Post generation state
  const [generatedPost, setGeneratedPost] = useState<ContentWriterResult | null>(null)
  const [editedPost, setEditedPost] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [isGeneratingPost, setIsGeneratingPost] = useState(false)
  const [postError, setPostError] = useState('')

  // Image generation state
  const [generatedImage, setGeneratedImage] = useState<string | null>(null)
  const [imageResponse, setImageResponse] = useState<ImageCreatorResult | null>(null)
  const [isGeneratingImage, setIsGeneratingImage] = useState(false)
  const [imageError, setImageError] = useState('')

  // UI state
  const [showCombinedPreview, setShowCombinedPreview] = useState(false)
  const [copySuccess, setCopySuccess] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSampleData, setShowSampleData] = useState(false)

  // Derive the data to display based on sample toggle
  const displayPost = showSampleData ? SAMPLE_POST : generatedPost
  const displayEditedPost = showSampleData ? (SAMPLE_POST.full_post ?? '') : editedPost
  const displayImage = showSampleData ? 'https://placehold.co/800x450/1a1a1a/ffffff?text=LinkedIn+Post+Image' : generatedImage
  const displayImageResponse = showSampleData ? SAMPLE_IMAGE_RESPONSE : imageResponse

  // ─── Handlers ────────────────────────────────────────────────────────────
  const handleGeneratePost = useCallback(async () => {
    if (!topic.trim()) return
    setIsGeneratingPost(true)
    setPostError('')
    setGeneratedPost(null)
    setEditedPost('')
    setGeneratedImage(null)
    setImageResponse(null)
    setActiveAgentId(CONTENT_WRITER_AGENT_ID)

    const message = `Topic: ${topic}\nTone: ${tone}\nAudience: ${audience || 'General LinkedIn audience'}\nKey Points: ${keyPoints || 'None specified'}`

    const result = await callAIAgent(message, CONTENT_WRITER_AGENT_ID)

    if (result.success && result?.response?.result) {
      setGeneratedPost(result.response.result as ContentWriterResult)
      setEditedPost(result.response.result?.full_post || '')
    } else {
      setPostError(result?.error || result?.response?.message || 'Failed to generate post. Please try again.')
    }

    setIsGeneratingPost(false)
    setActiveAgentId(null)
  }, [topic, tone, audience, keyPoints])

  const handleGenerateImage = useCallback(async () => {
    setIsGeneratingImage(true)
    setImageError('')
    setGeneratedImage(null)
    setImageResponse(null)
    setActiveAgentId(IMAGE_CREATOR_AGENT_ID)

    const postContent = editedPost || generatedPost?.full_post || ''
    const message = `Create a professional LinkedIn post image for this content:\nTopic: ${topic}\nPost content: ${postContent}`

    const result = await callAIAgent(message, IMAGE_CREATOR_AGENT_ID)

    if (result.success) {
      const files = result?.module_outputs?.artifact_files
      const imageUrl = Array.isArray(files) ? files[0]?.file_url : undefined
      if (imageUrl) {
        setGeneratedImage(imageUrl)
      }
      if (result?.response?.result) {
        setImageResponse(result.response.result as ImageCreatorResult)
      }
    } else {
      setImageError(result?.error || result?.response?.message || 'Failed to generate image. Please try again.')
    }

    setIsGeneratingImage(false)
    setActiveAgentId(null)
  }, [editedPost, generatedPost, topic])

  const handleCopy = useCallback(async () => {
    const textToCopy = showSampleData ? (SAMPLE_POST.full_post ?? '') : (editedPost || generatedPost?.full_post || '')
    try {
      await navigator.clipboard.writeText(textToCopy)
      setCopySuccess(true)
      setTimeout(() => setCopySuccess(false), 2000)
    } catch {
      // fallback: silent
    }
  }, [editedPost, generatedPost, showSampleData])

  const handleDownload = useCallback(async () => {
    const imgUrl = showSampleData ? displayImage : generatedImage
    if (!imgUrl) return
    try {
      const response = await fetch(imgUrl)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'linkedin-post-image.png'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch {
      // handle error silently
    }
  }, [generatedImage, showSampleData, displayImage])

  const hasPost = displayPost !== null
  const hasImage = displayImage !== null

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        {/* ─── Header ──────────────────────────────────────────────── */}
        <header className="border-b border-border bg-card">
          <div className="max-w-7xl mx-auto px-6 py-6 flex items-end justify-between">
            <div>
              <h1 className="font-serif text-2xl tracking-tight text-foreground">
                LinkedIn Post Generator Studio
              </h1>
              <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                Create compelling posts with AI-powered content and visuals
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
                Sample Data
              </Label>
              <Switch
                id="sample-toggle"
                checked={showSampleData}
                onCheckedChange={setShowSampleData}
              />
            </div>
          </div>
        </header>

        {/* ─── Main Content ────────────────────────────────────────── */}
        <main className="max-w-7xl mx-auto px-6 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">

            {/* ─── Left Panel: Input (40%) ──────────────────────────── */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="border border-border shadow-none bg-card">
                <CardHeader className="pb-4">
                  <CardTitle className="font-serif text-lg tracking-tight flex items-center gap-2">
                    <FiFileText className="w-4 h-4" />
                    Post Configuration
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  {/* Topic */}
                  <div className="space-y-2">
                    <Label htmlFor="topic" className="text-xs uppercase tracking-widest text-muted-foreground font-sans">
                      Topic / Idea
                    </Label>
                    <Textarea
                      id="topic"
                      placeholder="What do you want to post about?"
                      value={showSampleData ? 'Founder burnout and the importance of taking breaks as a startup CEO' : topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="min-h-[100px] bg-background border border-border text-sm leading-relaxed resize-y"
                      disabled={showSampleData}
                    />
                  </div>

                  {/* Tone Selector */}
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-widest text-muted-foreground font-sans">
                      Tone
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {TONE_OPTIONS.map((t) => {
                        const isActive = (showSampleData ? 'Storytelling' : tone) === t
                        return (
                          <button
                            key={t}
                            onClick={() => { if (!showSampleData) setTone(t) }}
                            disabled={showSampleData}
                            className={`px-3 py-1.5 text-xs font-medium border transition-colors ${isActive ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:bg-muted'}`}
                          >
                            {t}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Audience */}
                  <div className="space-y-2">
                    <Label htmlFor="audience" className="text-xs uppercase tracking-widest text-muted-foreground font-sans flex items-center gap-1.5">
                      <FiTarget className="w-3 h-3" />
                      Audience
                      <span className="text-muted-foreground/60 normal-case tracking-normal">(optional)</span>
                    </Label>
                    <Input
                      id="audience"
                      placeholder="e.g., Tech professionals, startup founders..."
                      value={showSampleData ? 'Startup founders and tech entrepreneurs' : audience}
                      onChange={(e) => setAudience(e.target.value)}
                      className="bg-background border border-border text-sm"
                      disabled={showSampleData}
                    />
                  </div>

                  {/* Key Points */}
                  <div className="space-y-2">
                    <Label htmlFor="keypoints" className="text-xs uppercase tracking-widest text-muted-foreground font-sans">
                      Key Points
                      <span className="text-muted-foreground/60 normal-case tracking-normal ml-1">(optional)</span>
                    </Label>
                    <Textarea
                      id="keypoints"
                      placeholder="Any specific points, data, or angles to cover..."
                      value={showSampleData ? 'Personal experience with burnout, practical recovery tips, sustainable work culture' : keyPoints}
                      onChange={(e) => setKeyPoints(e.target.value)}
                      className="min-h-[80px] bg-background border border-border text-sm leading-relaxed resize-y"
                      disabled={showSampleData}
                    />
                  </div>

                  {/* Generate Button */}
                  <Button
                    onClick={handleGeneratePost}
                    disabled={isGeneratingPost || showSampleData || !topic.trim()}
                    className="w-full gap-2 font-sans text-sm"
                  >
                    {isGeneratingPost ? (
                      <>
                        <Spinner className="w-4 h-4" />
                        Generating Post...
                      </>
                    ) : (
                      <>
                        <FiSend className="w-4 h-4" />
                        Generate Post
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Agent Status */}
              <AgentStatusCard activeAgentId={activeAgentId} />
            </div>

            {/* ─── Right Panel: Output (60%) ────────────────────────── */}
            <div className="lg:col-span-3 space-y-6">
              <ScrollArea className="h-auto">

                {/* Empty State */}
                {!hasPost && !isGeneratingPost && !postError && (
                  <Card className="border border-border shadow-none bg-card">
                    <CardContent className="py-20 flex flex-col items-center justify-center text-center">
                      <div className="w-16 h-16 border border-border flex items-center justify-center mb-5">
                        <FiEdit3 className="w-7 h-7 text-muted-foreground" />
                      </div>
                      <h3 className="font-serif text-lg tracking-tight mb-2">
                        Start Creating
                      </h3>
                      <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
                        Enter a topic in the left panel and generate your first LinkedIn post. The AI will craft a compelling hook, body, CTA, and hashtags.
                      </p>
                    </CardContent>
                  </Card>
                )}

                {/* Post Error */}
                {postError && !showSampleData && (
                  <Card className="border border-destructive/30 shadow-none bg-card">
                    <CardContent className="py-6 flex items-start gap-3">
                      <FiAlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-foreground">Post Generation Failed</p>
                        <p className="text-xs text-muted-foreground mt-1">{postError}</p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Loading Skeleton */}
                {isGeneratingPost && (
                  <Card className="border border-border shadow-none bg-card">
                    <CardHeader>
                      <Skeleton className="h-5 w-32" />
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-5/6" />
                      <Skeleton className="h-4 w-4/6" />
                      <Skeleton className="h-24 w-full" />
                      <Skeleton className="h-4 w-3/6" />
                      <div className="flex gap-2 mt-4">
                        <Skeleton className="h-6 w-20" />
                        <Skeleton className="h-6 w-24" />
                        <Skeleton className="h-6 w-16" />
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* ─── Post Preview Card ──────────────────────────────── */}
                {hasPost && !isGeneratingPost && !showCombinedPreview && (
                  <Card className="border border-border shadow-none bg-card">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="font-serif text-lg tracking-tight">
                          Generated Post
                        </CardTitle>
                        <div className="flex items-center gap-2">
                          {(displayPost?.character_count ?? 0) > 0 && (
                            <Badge variant="secondary" className="font-mono text-xs">
                              {displayPost?.character_count} chars
                            </Badge>
                          )}
                          <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5">
                            {copySuccess ? (
                              <>
                                <FiCheck className="w-3.5 h-3.5" />
                                Copied
                              </>
                            ) : (
                              <>
                                <FiCopy className="w-3.5 h-3.5" />
                                Copy
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      {/* Post Breakdown: Hook */}
                      {displayPost?.hook && (
                        <div className="space-y-1">
                          <p className="text-xs uppercase tracking-widest text-muted-foreground font-sans">Hook</p>
                          <p className="text-sm leading-relaxed font-medium text-foreground">{displayPost.hook}</p>
                        </div>
                      )}

                      {/* Post Breakdown: Body */}
                      {displayPost?.body && (
                        <div className="space-y-1">
                          <p className="text-xs uppercase tracking-widest text-muted-foreground font-sans">Body</p>
                          <div className="text-sm leading-relaxed text-foreground">
                            {renderMarkdown(displayPost.body)}
                          </div>
                        </div>
                      )}

                      {/* Post Breakdown: CTA */}
                      {displayPost?.cta && (
                        <div className="space-y-1">
                          <p className="text-xs uppercase tracking-widest text-muted-foreground font-sans">Call to Action</p>
                          <p className="text-sm leading-relaxed text-foreground">{displayPost.cta}</p>
                        </div>
                      )}

                      <Separator />

                      {/* Full Post (Editable) */}
                      <div className="space-y-1">
                        <p className="text-xs uppercase tracking-widest text-muted-foreground font-sans">Full Post</p>
                        <PostContentDisplay
                          post={displayPost as ContentWriterResult}
                          editedPost={displayEditedPost}
                          onEditedPostChange={setEditedPost}
                          isEditing={isEditing && !showSampleData}
                          onToggleEdit={() => { if (!showSampleData) setIsEditing(!isEditing) }}
                        />
                      </div>

                      {/* Hashtags */}
                      {Array.isArray(displayPost?.hashtags) && (displayPost?.hashtags?.length ?? 0) > 0 && (
                        <div className="space-y-2">
                          <p className="text-xs uppercase tracking-widest text-muted-foreground font-sans flex items-center gap-1.5">
                            <FiHash className="w-3 h-3" />
                            Hashtags
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {displayPost.hashtags.map((tag, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs font-mono">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Engagement Tips */}
                      {Array.isArray(displayPost?.engagement_tips) && (displayPost?.engagement_tips?.length ?? 0) > 0 && (
                        <EngagementTips tips={displayPost.engagement_tips} />
                      )}

                      <Separator />

                      {/* Action Buttons */}
                      <div className="flex items-center gap-3">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleGeneratePost}
                          disabled={isGeneratingPost || showSampleData || !topic.trim()}
                          className="gap-1.5"
                        >
                          <FiRefreshCw className="w-3.5 h-3.5" />
                          Regenerate Post
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowCombinedPreview(true)}
                          className="gap-1.5"
                        >
                          <FiEye className="w-3.5 h-3.5" />
                          LinkedIn Preview
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* ─── Combined LinkedIn Preview ──────────────────────── */}
                {showCombinedPreview && hasPost && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-lg tracking-tight">LinkedIn Preview</h3>
                      <Button variant="outline" size="sm" onClick={() => setShowCombinedPreview(false)} className="gap-1.5">
                        <FiEdit3 className="w-3.5 h-3.5" />
                        Back to Editor
                      </Button>
                    </div>
                    <LinkedInPreview
                      postText={displayEditedPost || displayPost?.full_post || ''}
                      imageUrl={displayImage}
                      imageAlt={displayImageResponse?.suggested_alt_text || 'LinkedIn post image'}
                    />
                  </div>
                )}

                {/* ─── Image Section ──────────────────────────────────── */}
                {hasPost && !isGeneratingPost && (
                  <Card className="border border-border shadow-none bg-card mt-6">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="font-serif text-lg tracking-tight flex items-center gap-2">
                          <FiImage className="w-4 h-4" />
                          Post Image
                        </CardTitle>
                        {hasImage && (
                          <Button variant="outline" size="sm" onClick={handleDownload} className="gap-1.5">
                            <FiDownload className="w-3.5 h-3.5" />
                            Download
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Image Error */}
                      {imageError && !showSampleData && (
                        <div className="flex items-start gap-3 p-3 border border-destructive/30 bg-destructive/5">
                          <FiAlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                          <p className="text-xs text-muted-foreground">{imageError}</p>
                        </div>
                      )}

                      {/* Image Loading */}
                      {isGeneratingImage && (
                        <div className="flex flex-col items-center justify-center py-16 gap-4">
                          <Spinner className="w-6 h-6" />
                          <p className="text-sm text-muted-foreground">Generating image...</p>
                        </div>
                      )}

                      {/* Image Preview */}
                      {hasImage && !isGeneratingImage && (
                        <div className="space-y-4">
                          <div className="relative border border-border overflow-hidden group">
                            <img
                              src={displayImage as string}
                              alt={displayImageResponse?.suggested_alt_text || 'Generated LinkedIn post image'}
                              className="w-full h-auto object-cover"
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                              <Button variant="secondary" size="sm" onClick={handleDownload} className="gap-1.5">
                                <FiDownload className="w-3.5 h-3.5" />
                                Download
                              </Button>
                            </div>
                          </div>

                          {/* Image Metadata */}
                          {displayImageResponse && (
                            <div className="space-y-3 text-xs">
                              {displayImageResponse.image_description && (
                                <div className="space-y-1">
                                  <p className="uppercase tracking-widest text-muted-foreground font-sans">Description</p>
                                  <p className="text-foreground leading-relaxed">{displayImageResponse.image_description}</p>
                                </div>
                              )}
                              {displayImageResponse.style && (
                                <div className="space-y-1">
                                  <p className="uppercase tracking-widest text-muted-foreground font-sans">Style</p>
                                  <Badge variant="outline" className="text-xs font-mono">{displayImageResponse.style}</Badge>
                                </div>
                              )}
                              {displayImageResponse.suggested_alt_text && (
                                <div className="space-y-1">
                                  <p className="uppercase tracking-widest text-muted-foreground font-sans">Alt Text</p>
                                  <p className="text-muted-foreground leading-relaxed italic">{displayImageResponse.suggested_alt_text}</p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* No Image Yet */}
                      {!hasImage && !isGeneratingImage && (
                        <div className="flex flex-col items-center justify-center py-10 text-center">
                          <div className="w-12 h-12 border border-border flex items-center justify-center mb-3">
                            <FiImage className="w-5 h-5 text-muted-foreground" />
                          </div>
                          <p className="text-xs text-muted-foreground max-w-xs">
                            Generate a professional image to accompany your LinkedIn post.
                          </p>
                        </div>
                      )}

                      {/* Image Actions */}
                      <div className="flex items-center gap-3">
                        {!hasImage ? (
                          <Button
                            onClick={handleGenerateImage}
                            disabled={isGeneratingImage || showSampleData}
                            className="gap-2 font-sans text-sm"
                          >
                            {isGeneratingImage ? (
                              <>
                                <Spinner className="w-4 h-4" />
                                Generating...
                              </>
                            ) : (
                              <>
                                <FiImage className="w-4 h-4" />
                                Generate Image
                              </>
                            )}
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleGenerateImage}
                            disabled={isGeneratingImage || showSampleData}
                            className="gap-1.5"
                          >
                            <FiRefreshCw className="w-3.5 h-3.5" />
                            Regenerate Image
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

              </ScrollArea>
            </div>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
