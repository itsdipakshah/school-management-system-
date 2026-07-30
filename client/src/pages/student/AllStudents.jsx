import React, { useCallback, useEffect, useMemo, useState } from 'react'
import useApi from '@/hooks/UseApi'
import { toast } from 'sonner'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Eye, GraduationCap, MapPin, Mail, Calendar, RotateCw, Search } from 'lucide-react'

const AllStudents = () => {
  const { get } = useApi()
  const [students, setStudents] = useState([])
  const [viewStudent, setViewStudent] = useState(null)
  const [isViewOpen, setIsViewOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const fetchStudents = useCallback(async () => {
    try {
      const response = await get('/students')
      if (response?.success && Array.isArray(response.students)) {
        setStudents(response.students)
      } else if (Array.isArray(response)) {
        setStudents(response)
      } else {
        toast.error('Unexpected students response from backend')
      }
    } catch (error) {
      console.error(error)
      toast.error('Failed to load students')
    }
  }, [get])

  useEffect(() => {
    fetchStudents()
  }, [fetchStudents])

  useEffect(() => {
    const handler = (e) => setSearchTerm(e.detail ?? '')
    window.addEventListener('adminSearch', handler)
    return () => window.removeEventListener('adminSearch', handler)
  }, [])

  const handleRefresh = async () => {
    try {
      setRefreshing(true)
      await fetchStudents()
      toast.success('Student list updated')
    } finally {
      setRefreshing(false)
    }
  }

  const handleView = (student) => {
    setViewStudent(student)
    setIsViewOpen(true)
  }

  const getFullName = (student) => {
    if (student.name) return student.name
    const first = student.firstName || ''
    const last = student.lastName || ''
    return `${first} ${last}`.trim() || 'N/A'
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const filteredStudents = useMemo(() => {
    const lowerSearch = (searchTerm || '').toLowerCase().trim()
    return students.filter((student) => {
      const fullName = getFullName(student).toLowerCase()
      const firstName = String(student.firstName || '').toLowerCase()
      const lastName = String(student.lastName || '').toLowerCase()
      const email = String(student.email || '').toLowerCase()
      const rollNum = String(student.rollNum || '').toLowerCase()

      return (
        !lowerSearch ||
        fullName.includes(lowerSearch) ||
        firstName.includes(lowerSearch) ||
        lastName.includes(lowerSearch) ||
        email.includes(lowerSearch) ||
        rollNum.includes(lowerSearch)
      )
    })
  }, [students, searchTerm])

  return (
    <div className="pl-16 pr-4 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Students</h2>
          <p className="text-muted-foreground">All registered students and their details.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search name, roll, email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="gap-2 h-9"
          >
            <RotateCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <div className="text-sm font-medium bg-muted px-3 py-1.5 rounded-md whitespace-nowrap">
            Total: {filteredStudents.length}
          </div>
        </div>
      </div>

      <div className="rounded-md border bg-card shadow-sm overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[220px]">Student</TableHead>
              <TableHead>Roll No</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Class</TableHead>
              <TableHead>Section</TableHead>
              <TableHead>Date of Birth</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredStudents.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                  No students found.
                </TableCell>
              </TableRow>
            ) : (
              filteredStudents.map((student) => {
                const fullName = getFullName(student)
                const avatarUrl = student.studentAvatar?.url || student.avatar?.url

                return (
                  <TableRow key={student._id || student.rollNum}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9 border">
                          <AvatarImage src={avatarUrl} alt={fullName} className="object-cover" />
                          <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
                            {fullName !== 'N/A' ? fullName.slice(0, 2).toUpperCase() : 'ST'}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-semibold text-foreground truncate max-w-[140px]">
                          {fullName}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{student.rollNum ?? 'N/A'}</TableCell>
                    <TableCell className="text-muted-foreground text-sm max-w-[180px] truncate">
                      {student.email || 'N/A'}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                        {student.sclassName || 'N/A'}
                      </span>
                    </TableCell>
                    <TableCell className="uppercase font-medium text-xs">{student.section || 'A'}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{formatDate(student.dob)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5 h-8 text-xs"
                        onClick={() => handleView(student)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Student Details</DialogTitle>
          </DialogHeader>

          {viewStudent && (
            <div className="flex flex-col items-center text-center space-y-4 py-2">
              <Avatar className="h-20 w-20 border-2 border-primary/20">
                <AvatarImage 
                  src={viewStudent.studentAvatar?.url || viewStudent.avatar?.url} 
                  alt={getFullName(viewStudent)} 
                  className="object-cover" 
                />
                <AvatarFallback className="text-xl font-bold bg-primary/10 text-primary">
                  {getFullName(viewStudent) !== 'N/A' ? getFullName(viewStudent).slice(0, 2).toUpperCase() : 'ST'}
                </AvatarFallback>
              </Avatar>

              <div>
                <h3 className="text-xl font-bold text-foreground">{getFullName(viewStudent)}</h3>
                <p className="text-sm text-primary font-medium">
                  Roll No: {viewStudent.rollNum ?? 'N/A'}
                </p>
              </div>

              <div className="w-full text-left space-y-3 text-sm border-t pt-4 mt-2">
                <div className="flex items-start gap-2.5">
                  <GraduationCap className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                  <div>
                    <span className="block font-semibold text-foreground">Class & Section</span>
                    <span className="text-muted-foreground">
                      {viewStudent.sclassName || 'N/A'} ({viewStudent.section || 'A'})
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Calendar className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                  <div>
                    <span className="block font-semibold text-foreground">Date of Birth</span>
                    <span className="text-muted-foreground">{formatDate(viewStudent.dob)}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Mail className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                  <div className="overflow-hidden">
                    <span className="block font-semibold text-foreground">Email Address</span>
                    <span className="text-muted-foreground truncate block">{viewStudent.email || 'N/A'}</span>
                  </div>
                </div>

                {(viewStudent.schoolName || viewStudent.school) && (
                  <div className="flex items-start gap-2.5">
                    <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                    <div>
                      <span className="block font-semibold text-foreground">School</span>
                      <span className="text-muted-foreground">{viewStudent.schoolName || viewStudent.school}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default AllStudents